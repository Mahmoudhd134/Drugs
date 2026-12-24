using ClinicHub.Application.Common.Results;
using MediatR;

namespace ClinicHub.Application.Features.Foundation.Contract;

/// <summary>
/// A request for someone's approval: one at a time waits for a subject. The module keeps the id with what it asked for, and
/// before it acts reads that request: is it approved, and for these values? For now nobody answers.
/// </summary>
public interface IApprovals
{
    /// <summary>
    /// The request that waits now. Exactly the same asked again while one waits is that one, with its id; anything different
    /// withdraws the one that waits and makes a new one. A permission nobody registered, or nobody named to approve, throws.
    /// </summary>
    Task<Result<Approval>> AskAsync(ApprovalRequest request, CancellationToken cancellationToken = default);

    /// <summary>Null when there is none.</summary>
    Task<Result<Approval>> GetAsync(long id, CancellationToken cancellationToken = default);

    /// <summary>The last one asked about it; null when nobody asked.</summary>
    Task<Result<Approval>> GetLastAsync(Subject subject, CancellationToken cancellationToken = default);

    /// <summary>
    /// Withdraws it if it still waits, and gives it as it is then: someone may have answered first. Null when there is none.
    /// </summary>
    Task<Result<Approval>> WithdrawAsync(long id, CancellationToken cancellationToken = default);
}

/// <param name="From">The value now, as the approver reads it.</param>
/// <param name="To">The value asked for.</param>
/// <param name="Reason">The asker's own words; null = none given. Like the values, never about a patient by name.</param>
/// <param name="UntilThen">What holds until the answer, and after a refusal.</param>
/// <param name="Permission">Who may approve: everyone who holds it; null = the people in <paramref name="StaffIds"/>.</param>
/// <param name="StaffIds">Who may approve, by name; null or empty = whoever holds <paramref name="Permission"/>.</param>
public sealed record ApprovalRequest(Subject Subject, Sentence What, string From, string To, string Reason, Sentence UntilThen,
    string Permission, IReadOnlyList<int> StaffIds = null);

/// <summary>One request, whole.</summary>
/// <param name="Request">As it was asked. Read back from the database, so the values of its sentences are JSON values.</param>
/// <param name="AskedBy">The staff member; null = the system.</param>
/// <param name="EndedBy">Who answered or withdrew it; null while it waits, and for the system.</param>
/// <param name="EndedAt">UTC; null while it waits.</param>
public sealed record Approval(long Id, ApprovalState State, ApprovalRequest Request, int? AskedBy, DateTime AskedAt, int? EndedBy, DateTime? EndedAt);

public enum ApprovalState
{
    Waiting,
    Approved,
    Refused,
    Withdrawn,
    NoLongerNeeded,
}

/// <summary>
/// A request doesn't wait any more: answered, withdrawn or no longer needed. Published after that was committed, so nothing a
/// handler does can undo it, and only once: a module reads the request again (<see cref="IApprovals.GetAsync"/>) for what became of it, and
/// never leans on having heard this. A handler looks at <see cref="Subject.Module"/> first: every module hears of all of them.
/// </summary>
public sealed record ApprovalEnded(long Id, Subject Subject) : INotification;
