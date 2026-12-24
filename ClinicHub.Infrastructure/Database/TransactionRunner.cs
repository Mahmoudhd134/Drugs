using ClinicHub.Application.Common.Abstractions;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Microsoft.EntityFrameworkCore.Storage;
using Microsoft.Extensions.Logging;
using Npgsql;

namespace ClinicHub.Infrastructure.Database;

/// <summary>
/// Scoped (one per request). Also the <see cref="IPostCommitActions"/> and <see cref="IAfterCommit"/> queues: only the
/// runner knows when the outermost transaction it opened has ended, and how.
/// </summary>
public sealed class TransactionRunner(AppDbContext db, ClinicContext clinic, ILogger<TransactionRunner> logger)
    : ITransactionRunner, IPostCommitActions, IAfterCommit
{
    private readonly List<Func<CancellationToken, Task>> postCommit = [];
    /// <summary>Only what the commit would really save: cut back at a rollback, a retry and a savepoint.</summary>
    private readonly List<Func<CancellationToken, Task>> afterCommit = [];

    /// <summary>True while the outermost transaction opened by this runner is open (scoped: one request, not thread safe).</summary>
    private bool inOwnTransaction;

    public async Task<T> RunAsync<T>(Func<CancellationToken, Task<T>> work, Func<T, bool> commit,
        CancellationToken cancellationToken = default)
    {
        if (db.Database.CurrentTransaction is { } current)
            return await JoinAsync(current, work, commit, cancellationToken);

        inOwnTransaction = true;
        try
        {
            return await RunOutermostAsync(work, commit, cancellationToken);
        }
        catch
        {
            afterCommit.Clear();
            throw;
        }
        finally
        {
            // Committed, rolled back or thrown, after the execution strategy is done (retries included)
            inOwnTransaction = false;
            // Taken out first: an action may open a transaction of its own
            var always = postCommit.ToList();
            var committed = afterCommit.ToList();
            postCommit.Clear();
            afterCommit.Clear();
            foreach (var action in always)
                await RunSafelyAsync(action);
            foreach (var action in committed)
                await RunQuietlyAsync(action);
        }
    }

    public async Task<T> ReadAsync<T>(Func<CancellationToken, Task<T>> read, CancellationToken cancellationToken = default)
    {
        var added = new List<EntityEntry>();
        void Remember(object sender, EntityTrackedEventArgs tracked)
        {
            if (!tracked.FromQuery)
                added.Add(tracked.Entry);
        }

        db.ChangeTracker.Tracked += Remember;
        try
        {
            return db.Database.CurrentTransaction is { } current
                ? await JoinAsync(current, read, _ => true, cancellationToken)
                : await read(cancellationToken);
        }
        catch
        {
            foreach (var entry in added)
                entry.State = EntityState.Detached;
            throw;
        }
        finally
        {
            db.ChangeTracker.Tracked -= Remember;
        }
    }

    public bool IsInTransaction => db.Database.CurrentTransaction is not null;

    /// <inheritdoc cref="IAfterCommit.AddAsync" />
    async Task IAfterCommit.AddAsync(Func<CancellationToken, Task> action)
    {
        ArgumentNullException.ThrowIfNull(action);
        if (inOwnTransaction)
        {
            var clinicId = clinic.ClinicId;
            afterCommit.Add(token => RunInClinicAsync(clinicId, action, token));
        }
        else if (db.Database.CurrentTransaction is null)
            await RunQuietlyAsync(action);
        else
            throw new InvalidOperationException(
                "Nothing tells when this transaction commits: open it with ITransactionRunner to queue something for after it.");
    }

    private async Task RunInClinicAsync(int? clinicId, Func<CancellationToken, Task> action, CancellationToken cancellationToken)
    {
        var (current, isWritingShared) = (clinic.ClinicId, clinic.WritingSharedCatalog);
        (clinic.ClinicId, clinic.WritingSharedCatalog) = (clinicId, false);
        try
        {
            await action(cancellationToken);
        }
        finally
        {
            (clinic.ClinicId, clinic.WritingSharedCatalog) = (current, isWritingShared);
        }
    }

    /// <inheritdoc cref="IPostCommitActions.AddAsync" />
    public async Task AddAsync(Func<CancellationToken, Task> action)
    {
        ArgumentNullException.ThrowIfNull(action);
        if (inOwnTransaction)
            postCommit.Add(action);
        else
            // No transaction of ours (none at all, or one opened elsewhere, e.g. the dev seed): now
            await RunSafelyAsync(action);
    }

    private async Task<T> RunOutermostAsync<T>(Func<CancellationToken, Task<T>> work, Func<T, bool> commit,
        CancellationToken cancellationToken)
    {
        // The strategy reruns the whole unit on a transient failure (when retries are enabled), so
        // every attempt starts from a clean change tracker and forgets what waited for its commit. The
        // post-commit actions of a failed attempt stay queued: running them is harmless (see IPostCommitActions)
        var attempt = 0;
        return await db.Database.CreateExecutionStrategy().ExecuteAsync(async token =>
        {
            if (attempt++ > 0)
            {
                db.ChangeTracker.Clear();
                afterCommit.Clear();
            }

            await using var transaction = await db.Database.BeginTransactionAsync(token);
            var result = await work(token);
            if (commit(result))
            {
                await CheckNothingFailedAsync(transaction, token);
                await transaction.CommitAsync(token);
            }
            else
            {
                await transaction.RollbackAsync(token);
                // What was "saved" is gone: later saves in this scope must not build on it
                db.ChangeTracker.Clear();
                afterCommit.Clear();
            }
            return result;
        }, cancellationToken);
    }

    /// <summary>
    /// PostgreSQL refuses everything after a failed statement and turns the commit into a rollback, without an error. A handler that caught
    /// that failure and answered success would lose what it saved in silence: here it fails instead, and what waits for the commit is forgotten.
    /// </summary>
    /// <remarks>Past EF, so it isn't one more line in the log for every command.</remarks>
    private static async Task CheckNothingFailedAsync(IDbContextTransaction transaction, CancellationToken cancellationToken)
    {
        var inDatabase = transaction.GetDbTransaction();
        await using var question = inDatabase.Connection!.CreateCommand();
        question.Transaction = inDatabase;
        question.CommandText = "SELECT 1";
        try
        {
            await question.ExecuteScalarAsync(cancellationToken);
        }
        catch (PostgresException exception) when (exception.SqlState == PostgresErrorCodes.InFailedSqlTransaction)
        {
            throw new InvalidOperationException(
                "A statement failed in this transaction and the failure was caught, so nothing in it can be saved. A query that may fail goes through ITransactionRunner.ReadAsync.", exception);
        }
    }

    /// <summary>
    /// Inside an outer transaction: a savepoint, released on success and rolled back to on failure. The
    /// change tracker is not cleared here (it also holds the outer unit's entities), so rows the inner unit
    /// saved stay tracked as saved: an outer handler must not reuse them after an inner failure.
    /// </summary>
    private async Task<T> JoinAsync<T>(IDbContextTransaction transaction,
        Func<CancellationToken, Task<T>> work, Func<T, bool> commit, CancellationToken cancellationToken)
    {
        var savepoint = $"command_{Guid.NewGuid():N}";
        var queuedBefore = afterCommit.Count;
        await transaction.CreateSavepointAsync(savepoint, cancellationToken);
        T result;
        try
        {
            result = await work(cancellationToken);
            // Fails when a statement in it had failed and was caught: gone back to like any other failure
            if (commit(result))
            {
                await transaction.ReleaseSavepointAsync(savepoint, cancellationToken);
                return result;
            }
        }
        catch
        {
            ForgetQueuedSince(queuedBefore);
            // Best effort: if the connection is broken, the original exception is the one to report
            try
            {
                await transaction.RollbackToSavepointAsync(savepoint, CancellationToken.None);
            }
            catch
            {
                // The outer transaction fails with it anyway
            }
            throw;
        }

        ForgetQueuedSince(queuedBefore);
        await transaction.RollbackToSavepointAsync(savepoint, cancellationToken);
        return result;
    }

    private void ForgetQueuedSince(int count) => afterCommit.RemoveRange(count, afterCommit.Count - count);

    /// <summary>For <see cref="IAfterCommit"/>: it may be about a patient or a message, so a failure is logged by its type only.</summary>
    private async Task RunQuietlyAsync(Func<CancellationToken, Task> action)
    {
        try
        {
            await action(CancellationToken.None);
        }
        catch (Exception exception)
        {
            logger.LogError("Something queued for after a commit failed: {ExceptionType}", exception.GetType().FullName);
        }
    }

    private async Task RunSafelyAsync(Func<CancellationToken, Task> action)
    {
        try
        {
            await action(CancellationToken.None);
        }
        catch (Exception exception)
        {
            logger.LogError(exception, "A post-commit action failed");
        }
    }
}
