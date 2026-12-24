namespace ClinicHub.Application.Common.Abstractions;

/// <summary>
/// Something kept in memory about what was saved (scoped), which must not outlive a rollback. <c>TransactionRunner</c> asks every one of them
/// before each transaction and each savepoint.
/// </summary>
public interface IRolledBack
{
    /// <summary>How it stands now: what comes back is called when everything saved since is rolled back, and puts it back so.</summary>
    Action Remember();
}
