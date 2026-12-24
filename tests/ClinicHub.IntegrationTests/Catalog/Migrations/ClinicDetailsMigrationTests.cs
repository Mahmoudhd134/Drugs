using ClinicHub.IntegrationTests.Harness.Builders;
using ClinicHub.IntegrationTests.Harness.Hosting;
using Shouldly;
using static ClinicHub.IntegrationTests.Catalog.Migrations.RenameMigrationKit;

namespace ClinicHub.IntegrationTests.Catalog.Migrations;

/// <summary>
/// <c>AddClinicDetails</c>, down → up → down → up on a database with rows of an ordinary, a trial, a suspended and a deleted clinic and
/// the template: it adds three columns and three tables, gives every clinic its place, says which jobs are like a ready one, and counts whoever
/// is there as having entered.
/// </summary>
[Collection(CatalogMigrationCollection.Name)]
[Trait("Area", "admin")]
public class ClinicDetailsMigrationTests(BareAppFixture app) : IntegrationTest(app)
{
    private const string Migration = "AddClinicDetails";
    private const string Previous = "AddCoreFoundation";

    [Fact]
    [Trait("Case", "CLIN-002")]
    [Trait("Case", "STF-002")]
    [Trait("Case", "STF-016")]
    [Trait("Case", "STF-025")]
    public async Task Down_and_up_twice_every_clinic_has_its_place_the_jobs_say_what_they_are_like_and_no_other_value_changed()
    {
        var template = await App.TemplateClinicIdAsync();
        var category = await MigrationData.TestCategoryAsync(App);
        var ordinary = await Data.Clinic();
        await Data.Protocol(ordinary).With(await Data.Drug(ordinary).InCategory(category));
        var trial = await Data.Clinic().Trial();
        var suspended = await Data.Clinic().Suspended();
        var suspendedTrial = await Data.Clinic().Trial().Suspended();
        var deleted = await Data.Clinic();
        foreach (var clinic in new[] { ordinary, trial, deleted })
        {
            await Data.Staff(clinic).WithRoles(clinic.RoleId("Doctor"), (await Data.Role(clinic).Named("Night manager")).Id);
            await Data.Staff(clinic).Inactive();
        }
        // Named by hand like the ready ones, where there are none
        foreach (var name in new[] { "Manager", "Secretary" }) await Data.Staff(ordinary).WithRoles((await Data.Role(ordinary).Named(name)).Id);
        await Data.DeleteClinicAsync(deleted);
        await InsertRoleAsync(App, template, "Doctor");

        string[] likes =
        [
            .. Likes(ordinary.Id, "Owner=owner", "Doctor=-", "Assistant=-", "Night manager=-", "Manager=-", "Secretary=-"),
            .. Likes(trial.Id, "Owner=owner", "Manager=manager", "Doctor=doctor", "Secretary=secretary", "Assistant=assistant", "Night manager=-"),
            .. Likes(suspended.Id, "Owner=owner", "Doctor=-", "Assistant=-"),
            .. Likes(suspendedTrial.Id, "Owner=owner", "Manager=manager", "Doctor=doctor", "Secretary=secretary", "Assistant=assistant"),
            .. Likes(deleted.Id, "Owner=owner", "Doctor=-", "Assistant=-", "Night manager=-"),
            .. Likes(template, "Doctor=-"),
        ];
        // Every table but the three new ones, every column but the three: names, permissions, holders and times of change too
        var rows = await RowsAsync();
        rows.ShouldContain(row => row.StartsWith("Clinics=6:"), "the template and five more");
        rows.ShouldContain(row => row.StartsWith("Staff=13:"), "five owners, six in three clinics and two more");

        try
        {
            foreach (var time in new[] { "first", "second" })
            {
                await MigrateAsync(App, Previous);
                (await HasColumnAsync(App, "Roles", "Like")).ShouldBeFalse($"{time} down");
                foreach (var column in new[] { "FirstEnteredAt", "StoppedAt" }) (await HasColumnAsync(App, "Staff", column)).ShouldBeFalse($"{time} down");
                (await ExistingTablesAsync(App, TableRows.ClinicDetailsTables)).ShouldBeEmpty($"{time} down");
                (await RowsAsync()).ShouldBe(rows, $"{time} down");

                await MigrateAsync(App, Migration);
                (await RowsAsync()).ShouldBe(rows, $"{time} up");
                (await PlacesAsync()).ShouldBe(new[] { template, ordinary.Id, trial.Id, suspended.Id, suspendedTrial.Id, deleted.Id }.Select(id => $"{id}: first, no address"),
                    ignoreOrder: true, $"{time} up");
                (await App.OutsideTheApp.ScalarAsync<int>("""SELECT ((SELECT count(*) FROM "ClinicProfiles") + (SELECT count(*) FROM "SavedChanges"))::int"""))
                    .ShouldBe(0, "nobody wrote or changed anything");
                (await LinesAsync("""SELECT format('%s/%s=%s', "ClinicId", "Name", coalesce("Like", '-')) FROM "Roles" """)).ShouldBe(likes, ignoreOrder: true, $"{time} up");
                (await App.OutsideTheApp.ScalarAsync<int>("""SELECT count(*)::int FROM "Staff" WHERE "FirstEnteredAt" IS NULL""")).ShouldBe(0, $"{time} up");
                (await HasColumnAsync(App, "Staff", "StoppedAt")).ShouldBeTrue($"{time} up");
                (await App.OutsideTheApp.ScalarAsync<int>("""SELECT count(*)::int FROM "Staff" WHERE "StoppedAt" IS NOT NULL"""))
                    .ShouldBe(0, "nobody knows when the three who are stopped were stopped");
            }
        }
        finally
        {
            await MigrateAsync(App, null);
        }
    }

    private Task<List<string>> RowsAsync() => TableRows.SnapshotAsync(App, TableRows.ClinicDetailsTables);

    private static IEnumerable<string> Likes(int clinicId, params string[] roles) => roles.Select(role => $"{clinicId}/{role}");

    /// <summary>One line per place, so a clinic with two shows twice.</summary>
    private Task<List<string>> PlacesAsync() => LinesAsync(
        """SELECT format('%s: %s, %s', "ClinicId", CASE WHEN "IsFirst" THEN 'first' ELSE 'another' END, coalesce("Address", 'no address')) FROM "ClinicPlaces" """);

    /// <summary>The one text column of <paramref name="select"/>, a line per row.</summary>
    private async Task<List<string>> LinesAsync(string select) =>
        (await App.OutsideTheApp.ScalarAsync<string>($"SELECT string_agg(line, E'\\n') FROM ({select}) AS lines(line)") ?? "")
        .Split('\n', StringSplitOptions.RemoveEmptyEntries).ToList();
}
