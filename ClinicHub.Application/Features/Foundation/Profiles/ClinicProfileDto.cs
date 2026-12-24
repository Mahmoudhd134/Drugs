namespace ClinicHub.Application.Features.Foundation.Profiles;

/// <summary>What the page of the clinic's details shows.</summary>
/// <param name="Name">The clinic's full name: read only.</param>
/// <param name="ShortName">Null = missing. So for the phone and the address.</param>
/// <param name="Numbers">The last number of each piece, sent back with its change.</param>
public sealed record ClinicProfileDto(string Name, string ShortName, string Phone, string Address, ProfileNumbers Numbers);

/// <summary>0 = never changed.</summary>
public sealed record ProfileNumbers(int ShortName, int Phone, int Address);
