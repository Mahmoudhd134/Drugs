using ClinicHub.Application.Features.Foundation.Profiles;
using ClinicHub.Application.Features.Foundation.Profiles.Commands.SaveClinicProfile;
using ClinicHub.Domain.Foundation;
using ClinicHub.IntegrationTests.Foundation.TestHost;
using ClinicHub.IntegrationTests.Harness.Assertions;
using ClinicHub.IntegrationTests.Harness.Clients;
using Microsoft.EntityFrameworkCore;

namespace ClinicHub.IntegrationTests.Foundation;

/// <summary>The clinic's details by HTTP, and everything a save of them may write.</summary>
internal static class ProfileApi
{
    public const string Route = "/api/v1/clinic-profile";

    public static async Task<ClinicProfileDto> ReadProfileAsync(this ApiClient client) => await (await client.GetAsync(Route)).ReadAsync<ClinicProfileDto>();

    /// <summary>One press of "Save", with what changed; <paramref name="operation"/> again is the same press.</summary>
    public static Task<HttpResponseMessage> SaveProfileAsync(this ApiClient client, ProfileChange shortName = null, ProfileChange phone = null, ProfileChange address = null,
        Guid? operation = null) => client.PutAsync(Route, new SaveClinicProfileCommand(operation ?? Guid.NewGuid(), shortName, phone, address));

    /// <summary>Whoever just read the page writes these: null = not touched. Asserts that it is saved.</summary>
    public static async Task<ClinicProfileDto> WriteProfileAsync(this ApiClient client, string shortName = null, string phone = null, string address = null)
    {
        var seen = (await client.ReadProfileAsync()).Numbers;
        return await (await client.SaveProfileAsync(Change(shortName, seen.ShortName), Change(phone, seen.Phone), Change(address, seen.Address))).ReadAsync<ClinicProfileDto>();
    }

    private static ProfileChange Change(string value, int seen) => value is null ? null : new ProfileChange(value, seen);

    /// <summary>Every row of the clinic that a save may write, as text: the same before and after = nothing was saved.</summary>
    public static async Task<List<string>> DetailsRowsAsync(this FoundationAppFixture host, int clinicId)
    {
        List<string> rows = [];
        await host.QueryDbAsync(async db =>
        {
            foreach (var p in await db.ClinicProfiles.IgnoreQueryFilters().AsNoTracking().Where(p => p.ClinicId == clinicId).ToListAsync())
                rows.Add($"profile {p.Id} {p.ShortName ?? "null"} {p.Phone ?? "null"} {p.UpdatedAt:O}");
            foreach (var p in await db.ClinicPlaces.IgnoreQueryFilters().AsNoTracking().Where(p => p.ClinicId == clinicId).OrderBy(p => p.Id).ToListAsync())
                rows.Add($"place {p.Id} {p.Address ?? "null"} {p.IsFirst} {p.UpdatedAt:O}");
            foreach (var c in await db.SavedChangeRows.IgnoreQueryFilters().AsNoTracking().Where(c => c.ClinicId == clinicId).OrderBy(c => c.Id).ToListAsync())
                rows.Add($"saved {c.Id} {c.Subject} {c.Piece} {c.Number} {c.Operation} {c.StaffId}");
            return true;
        });
        rows.AddRange((await host.EntriesAsync(clinicId)).Select(e => $"entry {e.Id} {e.Kind} {e.Data}"));
        return rows;
    }

    /// <summary>The clinic's lines of the change history.</summary>
    public static async Task<List<FoundationEntry>> HistoryAsync(this FoundationAppFixture host, int clinicId) =>
        (await host.EntriesAsync(clinicId)).Where(e => e.Kind == FoundationEntryKind.Change).ToList();
}
