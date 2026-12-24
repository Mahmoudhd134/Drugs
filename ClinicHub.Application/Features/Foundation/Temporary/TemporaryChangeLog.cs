using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Foundation.Contract;
using ClinicHub.Application.Features.Platform.Contract;
using ClinicHub.Domain.Foundation;

namespace ClinicHub.Application.Features.Foundation.Temporary;

/// <summary>The answer until the mechanism exists; replacing it is one registration.</summary>
internal sealed class TemporaryChangeLog(ICurrentClinic clinic, IFoundationEntryWriter entries) : IChangeLog
{
    public async Task<Result> AddAsync(SettingChange change, CancellationToken cancellationToken = default)
    {
        var subject = FoundationGuard.TextOf(change.Subject);
        if (!await clinic.IsTrialAsync(cancellationToken))
            return FoundationErrors.NotReleased;
        await entries.AddAsync(FoundationEntryKind.Change, subject, change, cancellationToken);
        return Result.Success();
    }
}
