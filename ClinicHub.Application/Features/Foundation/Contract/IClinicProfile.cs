using ClinicHub.Application.Common.Results;

namespace ClinicHub.Application.Features.Foundation.Contract;

/// <summary>The clinic's details and place. For now: no short name, phone or address, and one place.</summary>
public interface IClinicProfile
{
    Task<Result<ClinicProfile>> GetAsync(CancellationToken cancellationToken = default);
}

/// <param name="ShortName">Null = missing.</param>
/// <param name="PlacesCount">The number of the clinic's places.</param>
public sealed record ClinicProfile(string ShortName, string Phone, string Address, int PlacesCount);
