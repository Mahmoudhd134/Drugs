using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Foundation.Contract;
using ClinicHub.Application.Features.Platform.Contract;

namespace ClinicHub.Application.Features.Foundation.Temporary;

/// <summary>The answer until the mechanism exists; replacing it is one registration.</summary>
internal sealed class TemporaryStopping(ICurrentClinic clinic) : IStopping
{
    public async Task<Result<StopAnswer>> AskAsync(string kind, string id, CancellationToken cancellationToken = default)
    {
        if (!await clinic.IsTrialAsync(cancellationToken))
            return FoundationErrors.NotReleased;
        return new StopAnswer(MayStop: true, MayDelete: false, UsedIn: []);
    }
}
