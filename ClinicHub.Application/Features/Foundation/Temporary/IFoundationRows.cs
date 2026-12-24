using ClinicHub.Domain.Foundation;

namespace ClinicHub.Application.Features.Foundation.Temporary;

/// <summary>The writes of <c>FoundationEntries</c> that must be one statement (implemented in Infrastructure): in the current clinic, saved at once.</summary>
public interface IFoundationRows
{
    /// <summary>Adds the open item, or gives the one that is open about its subject this one's content, person and time.</summary>
    Task PutWaitingAsync(FoundationEntry item, CancellationToken cancellationToken = default);

    /// <summary>
    /// Adds the waiting approval and gives its id, or null when one already waits about its subject. When another transaction is
    /// adding one, waits for its end.
    /// </summary>
    Task<long?> AddApprovalAsync(FoundationEntry approval, CancellationToken cancellationToken = default);
}
