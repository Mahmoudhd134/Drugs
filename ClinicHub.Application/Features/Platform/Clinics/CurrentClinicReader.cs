using ClinicHub.Application.Features.Platform.Contract;

namespace ClinicHub.Application.Features.Platform.Clinics;

/// <summary>Read once per request.</summary>
internal sealed class CurrentClinicReader : ICurrentClinic
{
    public Task<CurrentClinic> GetAsync(CancellationToken cancellationToken = default) =>
        throw new NotImplementedException();
}
