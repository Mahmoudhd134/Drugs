namespace ClinicHub.Application.Common.Abstractions;

/// <summary>
/// Runs work in one database transaction. Implemented in Infrastructure with the EF execution
/// strategy, so a retried attempt reruns the whole unit. Used by the <c>TransactionBehavior</c>.
/// </summary>
public interface ITransactionRunner
{
    /// <summary>
    /// Runs <paramref name="work"/> in a transaction and commits only when <paramref name="commit"/>
    /// returns true for its result; otherwise, or on an exception, everything it wrote is rolled back.
    /// Inside an existing transaction it joins it through a savepoint instead of nesting: a failure
    /// rolls back to the savepoint, and the outer transaction decides the commit.
    /// </summary>
    Task<T> RunAsync<T>(Func<CancellationToken, Task<T>> work, Func<T, bool> commit,
        CancellationToken cancellationToken = default);

    /// <summary>
    /// Runs a read that may fail without taking an open transaction down with it (PostgreSQL refuses everything after a
    /// failed query): behind a savepoint, gone back to when it throws. The exception goes up, and what the read had added to
    /// the context is forgotten, so the caller's next save doesn't write it. No transaction open: just runs it.
    /// </summary>
    Task<T> ReadAsync<T>(Func<CancellationToken, Task<T>> read, CancellationToken cancellationToken = default);
}
