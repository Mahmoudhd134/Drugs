namespace ClinicHub.Application.Common.Abstractions;

/// <summary>
/// Runs work in one database transaction. Implemented in Infrastructure with the EF execution
/// strategy, so a retried attempt reruns the whole unit. Used by the <c>TransactionBehavior</c>.
/// </summary>
public interface ITransactionRunner
{
    /// <summary>
    /// Runs <paramref name="work"/> in a transaction and commits only when <paramref name="commit"/>
    /// returns true for its result; otherwise, or on an exception, everything it wrote is rolled back. A statement that failed in it, though
    /// the work caught that, throws here instead of committing nothing. (A <c>SaveChanges</c> that fails goes back to its own savepoint, so that one may be caught.)
    /// Inside an existing transaction it joins it through a savepoint instead of nesting: a failure
    /// rolls back to the savepoint, and the outer transaction decides the commit.
    /// <para>
    /// What the context tracks follows. An outermost one that fails, refused or thrown, empties it: load again what is still needed. An
    /// inner one first saves what the outer one had waiting; when it fails, what it added or loaded is forgotten, and the rows the outer one
    /// had loaded or added are the same objects with the values they had before it, so the outer one goes on with them.
    /// Where that can't be done (the inner one emptied the context itself, or changed a key), every later save of the outer one throws.
    /// A new row that waits from another clinic than the current one is refused: save before the clinic changes.
    /// </para>
    /// </summary>
    Task<T> RunAsync<T>(Func<CancellationToken, Task<T>> work, Func<T, bool> commit,
        CancellationToken cancellationToken = default);

    /// <summary>
    /// Runs a read that may fail without taking an open transaction down with it (PostgreSQL refuses everything after a
    /// failed query): behind a savepoint, gone back to when it throws, with what the context tracks, as an inner <see cref="RunAsync{T}"/> does.
    /// The exception goes up. No transaction open: just runs it, saves nothing of the caller's, and when it throws forgets what it had added or
    /// changed; what the caller hadn't saved yet still waits.
    /// </summary>
    Task<T> ReadAsync<T>(Func<CancellationToken, Task<T>> read, CancellationToken cancellationToken = default);
}
