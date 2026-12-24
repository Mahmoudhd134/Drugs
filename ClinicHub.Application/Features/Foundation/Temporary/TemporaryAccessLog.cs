using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Access.Contract;
using ClinicHub.Application.Features.Foundation.Contract;
using ClinicHub.Application.Features.Platform.Contract;
using ClinicHub.Domain.Foundation;

namespace ClinicHub.Application.Features.Foundation.Temporary;

/// <summary>The answer until the mechanism exists; replacing it is one registration.</summary>
internal sealed class TemporaryAccessLog(ICurrentClinic clinic, IFoundationEntryWriter entries, IRunningAct act) : IAccessLog
{
    public async Task<Result> AddAsync(PatientAccess access, CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(access.Part);
        if (!await clinic.IsTrialAsync(cancellationToken))
            return FoundationErrors.NotReleased;
        await entries.AddAsync(FoundationEntryKind.Access, subject: null, access, cancellationToken);
        act.AccessLineSaved();
        return Result.Success();
    }
}
