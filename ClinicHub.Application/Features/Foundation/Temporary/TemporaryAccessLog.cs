using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Foundation.Contract;
using ClinicHub.Application.Features.Platform.Contract;
using ClinicHub.Domain.Foundation;

namespace ClinicHub.Application.Features.Foundation.Temporary;

/// <summary>The answer until the mechanism exists; replacing it is one registration.</summary>
internal sealed class TemporaryAccessLog(ICurrentClinic clinic, IFoundationEntryWriter entries) : IAccessLog
{
    public async Task<Result> AddAsync(PatientAccess access, CancellationToken cancellationToken = default)
    {
        if (!await clinic.IsTrialAsync(cancellationToken))
            return FoundationErrors.NotReleased;
        await entries.AddAsync(FoundationEntryKind.Access, subject: null, access, cancellationToken);
        return Result.Success();
    }
}
