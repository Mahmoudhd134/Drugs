using ClinicHub.Application.Common.Access;

namespace ClinicHub.Application.Features.Foundation.Contract;

/// <summary>Is a piece released to the current clinic? For now: in a trial clinic yes, everywhere else no.</summary>
public interface IReleases
{
    Task<bool> IsReleasedAsync(Part part, CancellationToken cancellationToken = default);
}
