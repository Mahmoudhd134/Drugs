using ClinicHub.Application.Common.Results;

namespace ClinicHub.Application.Features.Foundation.Contract;

/// <summary>What waits for a person. For now kept and shown nowhere.</summary>
public interface IWaitingForYou
{
    Task<Result> AddAsync(WaitingItem item, CancellationToken cancellationToken = default);
    /// <summary>It is dealt with, whoever did it: kept, and marked settled. Nothing happens when nothing waits about it.</summary>
    Task<Result> SettleAsync(string subject, CancellationToken cancellationToken = default);
}

/// <param name="Subject">What it is about, once per thing.</param>
/// <param name="Permission">Everyone who holds it; or the people in <paramref name="StaffIds"/>.</param>
/// <param name="InsteadPermission">Who gets it when none of those people is active any more.</param>
public sealed record WaitingItem(string Subject, Sentence What, string Permission, IReadOnlyList<int> StaffIds,
    string InsteadPermission, bool IsUrgent, string Opens);
