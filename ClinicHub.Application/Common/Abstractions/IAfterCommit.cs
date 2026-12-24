namespace ClinicHub.Application.Common.Abstractions;

/// <summary>
/// What must happen only when the data is really saved (scoped; implemented by Infrastructure's <c>TransactionRunner</c>),
/// unlike <see cref="IPostCommitActions"/>, which also runs after a rollback.
/// </summary>
public interface IAfterCommit
{
    /// <summary>A transaction is open, whoever opened it: an action doesn't run before its commit.</summary>
    bool IsInTransaction { get; }

    /// <summary>
    /// Inside a transaction of <see cref="ITransactionRunner"/>: runs once, after the outermost one committed. Forgotten when
    /// it rolls back, at every retry, and when the inner command that queued it goes back to its savepoint. No transaction
    /// open: runs at once. Inside a transaction opened elsewhere: throws, since nothing would tell when it commits. An action
    /// that throws is logged; the others run and the caller keeps its success. It runs in the clinic that was set when it was
    /// queued, or in none, also when the block that had set it is over by then.
    /// </summary>
    Task AddAsync(Func<CancellationToken, Task> action);
}
