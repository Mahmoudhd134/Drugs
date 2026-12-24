using ClinicHub.Application.Common.Abstractions;
using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Foundation.Contract;
using ClinicHub.Application.Features.Platform.Contract;
using ClinicHub.Domain.Foundation;
using Microsoft.EntityFrameworkCore;

namespace ClinicHub.Application.Features.Foundation.Temporary;

/// <summary>The answer until the mechanism exists; replacing it is one registration.</summary>
internal sealed class TemporaryWaitingForYou(ICurrentClinic clinic, IAppDbContext db, IFoundationEntryWriter entries) : IWaitingForYou
{
    public async Task<Result> AddAsync(WaitingItem item, CancellationToken cancellationToken = default)
    {
        if (!await clinic.IsTrialAsync(cancellationToken))
            return FoundationErrors.NotReleased;
        // Once per thing: the new one takes the place of the old
        db.FoundationEntries.RemoveRange(await About(item.Subject).ToListAsync(cancellationToken));
        await entries.AddAsync(FoundationEntryKind.Waiting, item.Subject, item, cancellationToken);
        return Result.Success();
    }

    public async Task<Result> SettleAsync(string subject, CancellationToken cancellationToken = default)
    {
        if (!await clinic.IsTrialAsync(cancellationToken))
            return FoundationErrors.NotReleased;
        await About(subject).ExecuteUpdateAsync(s => s.SetProperty(e => e.Kind, FoundationEntryKind.Settled), cancellationToken);
        return Result.Success();
    }

    private IQueryable<FoundationEntry> About(string subject) =>
        db.FoundationEntries.Where(e => e.Kind == FoundationEntryKind.Waiting && e.Subject == subject);
}
