using ClinicHub.Application.Common.Results;

namespace ClinicHub.Application.Features.Foundation.Contract;

/// <summary>The clinic's details and place, as they are now: ask each time and keep no copy, but in what was printed or sent.</summary>
public interface IClinicProfile
{
    Task<Result<ClinicProfile>> GetAsync(CancellationToken cancellationToken = default);
}

/// <param name="ShortName">Null = missing.</param>
/// <param name="Phone">Null = missing: whoever shows it leaves its whole line out. So for the address.</param>
/// <param name="PlacesCount">The number of the clinic's places.</param>
/// <param name="PlaceId">The clinic's place, for whatever belongs to one.</param>
public sealed record ClinicProfile(string ShortName, string Phone, string Address, int PlacesCount, int PlaceId);
