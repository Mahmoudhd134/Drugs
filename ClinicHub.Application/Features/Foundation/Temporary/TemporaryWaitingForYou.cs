using ClinicHub.Application.Common.Abstractions;
using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Foundation.Contract;
using ClinicHub.Application.Features.Platform.Contract;
using ClinicHub.Domain.Foundation;
using Microsoft.EntityFrameworkCore;

namespace ClinicHub.Application.Features.Foundation.Temporary;

/// <summary>The answer until the mechanism exists; replacing it is one registration.</summary>
internal sealed class TemporaryWaitingForYou(
    ICurrentClinic clinic,
    IAppDbContext db,
    IFoundationEntryWriter entries,
    IFoundationRows rows,
    ICurrentUser currentUser,
    TimeProvider clock) : IWaitingForYou
{
    public async Task<Result> AddAsync(WaitingItem item, CancellationToken cancellationToken = default)
    {
        var subject = FoundationGuard.TextOf(item.Subject);
        FoundationGuard.CheckPeople(item.Permission, item.StaffIds, item.InsteadPermission);
        if (!await clinic.IsTrialAsync(cancellationToken))
            return FoundationErrors.NotReleased;
        await rows.PutWaitingAsync(entries.New(FoundationEntryKind.Waiting, subject, item), cancellationToken);
        return Result.Success();
    }

    public async Task<Result> SettleAsync(Subject subject, CancellationToken cancellationToken = default)
    {
        var text = FoundationGuard.TextOf(subject);
        if (!await clinic.IsTrialAsync(cancellationToken))
            return FoundationErrors.NotReleased;
        var now = clock.GetUtcNow().UtcDateTime;
        await db.FoundationEntries.Where(e => e.Kind == FoundationEntryKind.Waiting && e.Subject == text)
            .ExecuteUpdateAsync(s => s
                .SetProperty(e => e.Kind, FoundationEntryKind.Settled)
                .SetProperty(e => e.EndedBy, currentUser.StaffId)
                .SetProperty(e => e.EndedAt, now), cancellationToken);
        return Result.Success();
    }
}
