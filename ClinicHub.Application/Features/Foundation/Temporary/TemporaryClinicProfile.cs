using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Foundation.Contract;
using ClinicHub.Application.Features.Platform.Contract;

namespace ClinicHub.Application.Features.Foundation.Temporary;

/// <summary>The answer until the mechanism exists; replacing it is one registration.</summary>
internal sealed class TemporaryClinicProfile(ICurrentClinic clinic) : IClinicProfile
{
    public async Task<Result<ClinicProfile>> GetAsync(CancellationToken cancellationToken = default)
    {
        if (!await clinic.IsTrialAsync(cancellationToken))
            return FoundationErrors.NotReleased;
        return new ClinicProfile(ShortName: null, Phone: null, Address: null, PlacesCount: 1);
    }
}
