using ClinicHub.Application.Common.Results;

namespace ClinicHub.Application.Features.Foundation.Contract;

/// <summary>What waits for a person: one open item for a subject. For now kept and shown nowhere.</summary>
public interface IWaitingForYou
{
    /// <summary>
    /// Added again about the same subject, it takes the place of the open one, also at the same moment. A permission nobody
    /// registered, or an item for nobody, throws.
    /// </summary>
    Task<Result> AddAsync(WaitingItem item, CancellationToken cancellationToken = default);

    /// <summary>It is dealt with, whoever did it: kept, with who and when. Nothing happens when nothing waits about it.</summary>
    Task<Result> SettleAsync(Subject subject, CancellationToken cancellationToken = default);
}

/// <param name="Permission">Everyone who holds it; null = the people in <paramref name="StaffIds"/>.</param>
/// <param name="StaffIds">Null or empty = whoever holds <paramref name="Permission"/>.</param>
/// <param name="InsteadPermission">Who gets it when none of those people is active any more.</param>
/// <param name="IsForInformation">There is nothing to do about it, only to know it.</param>
public sealed record WaitingItem(Subject Subject, Sentence What, string Permission, IReadOnlyList<int> StaffIds,
    string InsteadPermission, bool IsUrgent, string Opens, bool IsForInformation = false);
