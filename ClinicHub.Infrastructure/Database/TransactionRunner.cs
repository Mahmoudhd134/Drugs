using System.Runtime.CompilerServices;
using ClinicHub.Application.Common.Abstractions;
using ClinicHub.Domain.Common;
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
public sealed class TransactionRunner : ITransactionRunner, IPostCommitActions, IAfterCommit
{
    private readonly AppDbContext db;
    private readonly ClinicContext clinic;
    private readonly IEnumerable<IRolledBack> rolledBack;
    private readonly ILogger<TransactionRunner> logger;

    private readonly List<Func<CancellationToken, Task>> postCommit = [];
    /// <summary>Only what the commit would really save: cut back at a rollback, a retry and a savepoint.</summary>
    private readonly List<Func<CancellationToken, Task>> afterCommit = [];

    /// <summary>True while the outermost transaction opened by this runner is open (scoped: one request, not thread safe).</summary>
    private bool inOwnTransaction;

    /// <summary>What a failed inner command left couldn't be put back: every save fails until the context is emptied.</summary>
    private bool isLeftWrong;

    /// <summary>The clinic a new row was added in. The row itself says it only once it is saved.</summary>
    private readonly ConditionalWeakTable<object, StrongBox<int>> addedIn = [];

    public TransactionRunner(AppDbContext db, ClinicContext clinic, IEnumerable<IRolledBack> rolledBack, ILogger<TransactionRunner> logger)
    {
        (this.db, this.clinic, this.rolledBack, this.logger) = (db, clinic, rolledBack, logger);
        db.SavingChanges += (_, _) => ThrowIfLeftWrong();
        db.ChangeTracker.Tracked += (_, tracked) => RememberClinicOf(tracked.Entry);
        db.ChangeTracker.StateChanged += (_, changed) => RememberClinicOf(changed.Entry);
    }

    public async Task<T> RunAsync<T>(Func<CancellationToken, Task<T>> work, Func<T, bool> commit,
        CancellationToken cancellationToken = default)
    {
        if (db.Database.CurrentTransaction is { } current)
            return await JoinAsync(current, work, commit, cancellationToken);

        inOwnTransaction = true;
        var putBack = RememberAll();
        try
        {
            return await RunOutermostAsync(work, commit, ForgetAll, cancellationToken);
        }
        catch
        {
            ForgetAll();
            throw;
        }
        finally
        {
            // Committed, rolled back or thrown, after the execution strategy is done (retries included)
            inOwnTransaction = false;
            // It ended well without another save: the next command in this scope starts clean
            if (isLeftWrong)
                Empty();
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

        // Nothing of it was saved, so nothing of it may wait for the next save in this scope, maybe in another clinic
        void ForgetAll()
        {
            Empty();
            afterCommit.Clear();
            putBack();
        }
    }

    private void Empty()
    {
        db.ChangeTracker.Clear();
        isLeftWrong = false;
    }

    private void ThrowIfLeftWrong()
    {
        if (isLeftWrong)
            throw new InvalidOperationException(
                "An inner command or read failed and what it had changed in the loaded rows couldn't be taken back, so nothing more can be saved here.");
    }

    private void RememberClinicOf(EntityEntry entry)
    {
        if (entry.State == EntityState.Added && clinic.ClinicId is { } clinicId && entry.Entity is IClinicOwned or IClinicOrShared or IClinicOrNone)
            addedIn.TryAdd(entry.Entity, new StrongBox<int>(clinicId));
    }

    /// <summary>A new row gets the clinic that is current when it is saved, and here the runner saves, not the one who added it.</summary>
    private void ThrowIfAnotherClinicWaits()
    {
        foreach (var entry in db.ChangeTracker.Entries().Where(e => e.State == EntityState.Added))
        {
            if (!addedIn.TryGetValue(entry.Entity, out var of) || of.Value == clinic.ClinicId)
                continue;
            var own = entry.Property(nameof(IClinicOwned.ClinicId));
            if (own.IsTemporary || own.CurrentValue is null or 0)
                throw new InvalidOperationException(
                    $"A new {entry.Metadata.ClrType.Name} of clinic {of.Value} isn't saved yet and the current clinic is {clinic.ClinicId?.ToString() ?? "(none)"}: save before the clinic changes.");
        }
    }

    private Action RememberAll()
    {
        var all = rolledBack.Select(one => one.Remember()).ToList();
        return () => all.ForEach(putBack => putBack());
    }

    public async Task<T> ReadAsync<T>(Func<CancellationToken, Task<T>> read, CancellationToken cancellationToken = default)
    {
        if (db.Database.CurrentTransaction is { } current)
            return await JoinAsync(current, read, _ => true, cancellationToken);
        var before = new TrackedRows(db);
        try
        {
            return await read(cancellationToken);
        }
        catch
        {
            isLeftWrong |= !before.TryPutBack(mayBeEmptied: true);
            throw;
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

    private async Task<T> RunOutermostAsync<T>(Func<CancellationToken, Task<T>> work, Func<T, bool> commit, Action forget,
        CancellationToken cancellationToken)
    {
        // The strategy reruns the whole unit on a transient failure (when retries are enabled), so
        // every attempt starts from a clean change tracker and forgets what waited for its commit. The
        // post-commit actions of a failed attempt stay queued: running them is harmless (see IPostCommitActions)
        var attempt = 0;
        return await db.Database.CreateExecutionStrategy().ExecuteAsync(async token =>
        {
            if (attempt++ > 0)
                forget();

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
                forget();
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
    /// Inside an outer transaction: a savepoint, released on success and rolled back to on failure. What the outer one hadn't saved yet is
    /// saved before it, so the inner one's failure can't take that along, and the context goes back to what it held then.
    /// </summary>
    private async Task<T> JoinAsync<T>(IDbContextTransaction transaction,
        Func<CancellationToken, Task<T>> work, Func<T, bool> commit, CancellationToken cancellationToken)
    {
        ThrowIfAnotherClinicWaits();
        await db.SaveChangesAsync(cancellationToken);
        var savepoint = $"command_{Guid.NewGuid():N}";
        await transaction.CreateSavepointAsync(savepoint, cancellationToken);
        var before = new TrackedRows(db);
        var queuedBefore = afterCommit.Count;
        var putBack = RememberAll();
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
            // Best effort: if the connection is broken, the original exception is the one to report
            try
            {
                await transaction.RollbackToSavepointAsync(savepoint, CancellationToken.None);
            }
            catch
            {
                // The outer transaction fails with it anyway
            }
            Forget();
            throw;
        }

        await transaction.RollbackToSavepointAsync(savepoint, CancellationToken.None);
        Forget();
        return result;

        void Forget()
        {
            afterCommit.RemoveRange(queuedBefore, afterCommit.Count - queuedBefore);
            putBack();
            isLeftWrong |= !before.TryPutBack(mayBeEmptied: false);
        }
    }

    /// <summary>For <see cref="IAfterCommit"/>: it may be about a patient or a message, so a failure is logged by its type only.</summary>
    private async Task RunQuietlyAsync(Func<CancellationToken, Task> action)
    {
        var before = new TrackedRows(db);
        try
        {
            await action(CancellationToken.None);
        }
        catch (Exception exception)
        {
            // Nobody goes on with the rows of an action: if they can't be put back, the next one starts clean
            if (!before.TryPutBack(mayBeEmptied: true))
                Empty();
            logger.LogError("Something queued for after a commit failed: {ExceptionType}", exception.GetType().FullName);
        }
    }

    private async Task RunSafelyAsync(Func<CancellationToken, Task> action)
    {
        var before = new TrackedRows(db);
        try
        {
            await action(CancellationToken.None);
        }
        catch (Exception exception)
        {
            // Nobody goes on with the rows of an action: if they can't be put back, the next one starts clean
            if (!before.TryPutBack(mayBeEmptied: true))
                Empty();
            logger.LogError(exception, "A post-commit action failed");
        }
    }
}
