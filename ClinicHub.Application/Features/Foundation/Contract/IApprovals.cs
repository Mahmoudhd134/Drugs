using ClinicHub.Application.Common.Results;

namespace ClinicHub.Application.Features.Foundation.Contract;

/// <summary>A request for someone's approval. For now it stays waiting.</summary>
public interface IApprovals
{
    Task<Result<ApprovalState>> AskAsync(ApprovalRequest request, CancellationToken cancellationToken = default);
    /// <summary><see cref="ApprovalState.None"/> when nobody asked about it.</summary>
    Task<Result<ApprovalState>> GetAsync(string subject, CancellationToken cancellationToken = default);
}

/// <param name="Permission">Who may approve.</param>
public sealed record ApprovalRequest(string Subject, Sentence What, string From, string To, string Permission);

public enum ApprovalState
{
    None,
    Waiting,
    Approved,
    Refused,
    Withdrawn,
    NoLongerNeeded,
}
