using ClinicHub.IntegrationTests.Harness.Hosting;
using Microsoft.EntityFrameworkCore;
using Shouldly;
using static ClinicHub.IntegrationTests.Catalog.Migrations.RenameMigrationKit;

namespace ClinicHub.IntegrationTests.Catalog.Migrations;

/// <summary>
/// <c>AddCoreFoundation</c> (tech overview § Migrations; clinic-scoping tech § Data model), down → up → down → up on a
/// database with rows: it only adds
/// <c>Clinics.IsTrial</c>, false for every row that was there, its check constraint, and six empty tables.
/// </summary>
[Collection(CatalogMigrationCollection.Name)]
[Trait("Area", "admin")]
public class CoreFoundationMigrationTests(BareAppFixture app) : IntegrationTest(app)
{
    private const string Migration = "AddCoreFoundation";
    private const string Previous = "AddAttachments";

    [Fact]
    [Trait("Case", "TRIAL-040")]
    [Trait("Case", "TRIAL-041")]
    [Trait("Case", "TRIAL-042")]
    [Trait("Case", "LOOK-086")]
    [Trait("Case", "REQ-109")]
    public async Task Down_and_up_twice_only_the_mark_and_the_new_tables_go_and_the_mark_comes_back_false()
    {
        var category = await MigrationData.TestCategoryAsync(App);
        var clinic = await Data.Clinic();
        await Data.Staff(clinic);
        await Data.Protocol(clinic).With(await Data.Drug(clinic).InCategory(category));
        await Data.Clinic().Suspended();
        await Data.Clinic().Deleted();
        var trial = await Data.Clinic().Trial();
        // A clinic's choice of its look goes with its table
        await App.OutsideTheApp.ExecuteAsync("""INSERT INTO "ClinicLooks" ("ClinicId", "Theme", "CreatedAt", "UpdatedAt") VALUES (@p0, 'nabd', now(), now())""", trial.Id);
        // Every table that was there, and every column but the mark (TableRows)
        var rows = await RowsAsync();
        rows.ShouldContain(row => row.StartsWith("Clinics=5:"), "the template and four more");
        await ShouldHaveTheMarkAsync(trials: 1);
        await ShouldHaveTheIndexOfWhatWaitsAsync("at first");

        try
        {
            foreach (var time in new[] { "first", "second" })
            {
                await MigrateAsync(App, Previous);
                (await HasColumnAsync(App, "Clinics", "IsTrial")).ShouldBeFalse($"{time} down");
                (await ConstraintCountAsync()).ShouldBe(0, $"{time} down");
                (await ExistingTablesAsync(App, TableRows.CoreFoundationTables)).ShouldBeEmpty($"{time} down");
                (await RowsAsync()).ShouldBe(rows, $"{time} down");

                await MigrateAsync(App, Migration);
                // The dropped mark doesn't come back: also the clinic that had it is an ordinary one
                await ShouldHaveTheMarkAsync(trials: 0);
                (await ExistingTablesAsync(App, TableRows.CoreFoundationTables)).ShouldBe(TableRows.CoreFoundationTables.ToList(), $"{time} up");
                await ShouldHaveTheIndexOfWhatWaitsAsync($"{time} up");
                (await RowsAsync()).ShouldBe(rows, $"{time} up");
                (await App.OutsideTheApp.ScalarAsync<long>("""SELECT count(*) FROM "ClinicLooks" """)).ShouldBe(0, "nobody chose for a clinic");
            }
        }
        finally
        {
            await MigrateAsync(App, null);
        }

        (await App.QueryDbAsync(db => db.Clinics.Where(c => c.Id == trial.Id).Select(c => c.IsTrial).SingleAsync())).ShouldBeFalse();
    }

    private Task<List<string>> RowsAsync() => TableRows.SnapshotAsync(App, [.. TableRows.CoreFoundationTables, .. TableRows.ClinicDetailsTables]);

    private async Task ShouldHaveTheMarkAsync(int trials)
    {
        (await App.OutsideTheApp.ScalarAsync<string>(
            """SELECT data_type || '/' || is_nullable || '/' || column_default FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'Clinics' AND column_name = 'IsTrial'"""))
            .ShouldBe("boolean/NO/false");
        (await ConstraintCountAsync()).ShouldBe(1);
        (await App.OutsideTheApp.ScalarAsync<int>("""SELECT count(*)::int FROM "Clinics" WHERE "IsTrial" """)).ShouldBe(trials);
    }

    private Task<int> ConstraintCountAsync() => App.OutsideTheApp.ScalarAsync<int>(
        """SELECT count(*)::int FROM pg_constraint WHERE contype = 'c' AND conrelid = '"Clinics"'::regclass AND conname = 'CK_Clinics_TemplateNotTrial'""");

    private async Task ShouldHaveTheIndexOfWhatWaitsAsync(string when)
    {
        var index = await App.OutsideTheApp.ScalarAsync<string>(
            """SELECT indexdef FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'SendRequests' AND indexname = 'IX_SendRequests_Waiting'""");
        index.ShouldNotBeNull(when);
        index.ShouldContain("""("CreatedAt") WHERE""", Case.Sensitive, when);
        index.ShouldContain("'waiting'", Case.Sensitive, when);
    }
}
