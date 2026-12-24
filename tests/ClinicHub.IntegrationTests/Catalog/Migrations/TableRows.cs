using ClinicHub.IntegrationTests.Harness.Hosting;

namespace ClinicHub.IntegrationTests.Catalog.Migrations;

/// <summary>The rows of the public tables as a migration test compares them, read by SQL.</summary>
public static class TableRows
{
    /// <summary>
    /// The columns a migration added to a table that was already there. A test that goes below that migration compares
    /// every other column: leaving one out here for any other reason would hide a change of data.
    /// </summary>
    private static readonly Dictionary<string, string[]> AddedLater = new() { ["Clinics"] = ["IsTrial"], ["Roles"] = ["Like"], ["Staff"] = ["FirstEnteredAt", "StoppedAt"] };

    /// <summary>The tables of <c>AddCoreFoundation</c>: gone below it, so a test that goes there leaves them out.</summary>
    public static readonly string[] CoreFoundationTables =
        ["ClinicLooks", "FoundationEntries", "OutcomeReports", "SelfCheck", "SendRequests", "TimedTasks"];

    /// <summary>The tables of <c>AddClinicDetails</c>, in the same way.</summary>
    public static readonly string[] ClinicDetailsTables = ["ClinicPlaces", "ClinicProfiles", "SavedChanges"];

    /// <summary>
    /// Every public table but <paramref name="except"/> as <c>name=count:checksum</c>, sorted, over all its rows and columns
    /// (by name, whatever their order) but those of <see cref="AddedLater"/>: equal snapshots = no row changed. Reads the
    /// table list each time, so a table created or dropped by the migration shows too.
    /// </summary>
    public static async Task<List<string>> SnapshotAsync(AppFixture app, params string[] except)
    {
        var tables = await app.OutsideTheApp.ScalarAsync<string>(
            """
            SELECT string_agg(table_name, ',' ORDER BY table_name) FROM information_schema.tables
            WHERE table_schema = 'public' AND table_type = 'BASE TABLE' AND table_name <> '__EFMigrationsHistory' AND NOT table_name = ANY(@p0)
            """, (object)except);
        var rows = new List<string>();
        foreach (var table in tables.Split(','))
        {
            // The table name comes from the query above, never input
            var checksum = await app.OutsideTheApp.ScalarAsync<string>(
                $"""
                SELECT count(*)::text || ':' || coalesce(md5(string_agg(r, E'\n' ORDER BY r)), '')
                FROM (SELECT (to_jsonb(t) - @p0)::text AS r FROM "{table}" t) rows
                """, (object)AddedLater.GetValueOrDefault(table, []));
            rows.Add($"{table}={checksum}");
        }

        return rows;
    }
}
