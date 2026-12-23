using ClinicHub.Application.Common.Access;
using ClinicHub.Application.Features.Foundation.Contract;

namespace ClinicHub.Application.Features.Foundation.Temporary;

/// <summary>The answer until the mechanism exists; replacing it is one registration.</summary>
internal sealed class TemporaryReleases : IReleases
{
    public Task<bool> IsReleasedAsync(Part part, CancellationToken cancellationToken = default) =>
        throw new NotImplementedException();
}
