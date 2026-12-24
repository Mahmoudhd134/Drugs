using ClinicHub.IntegrationTests.Admin;
using ClinicHub.IntegrationTests.Foundation;
using ClinicHub.IntegrationTests.Foundation.TestHost;
using ClinicHub.IntegrationTests.Harness.Assertions;
using ClinicHub.IntegrationTests.Harness.Builders;
using ClinicHub.IntegrationTests.Harness.Clients;
using Shouldly;

namespace ClinicHub.IntegrationTests.Access;

/// <summary>When a staff member was stopped: kept for the clinic's data download, and shown nowhere else.</summary>
[Collection(FoundationCollection.Name)]
[Trait("Area", "access")]
public class StoppedMomentTests(FoundationAppFixture app) : FoundationTest(app)
{
    private DateTime Now => Clock.GetUtcNow().UtcDateTime;

    /// <summary>As the database has it, in UTC; "-" for none.</summary>
    private Task<string> StoppedAtAsync(int staffId) => App.OutsideTheApp.ScalarAsync<string>(
        """SELECT coalesce(to_char("StoppedAt" AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS'), '-') FROM "Staff" WHERE "Id" = @p0""", staffId);

    private static string Text(DateTime moment) => moment.ToString("yyyy-MM-dd HH:mm:ss");

    private async Task SaveAsync(ClinicHandle clinic, StaffHandle staff, bool isActive, string name = null, string job = "Doctor")
    {
        var answer = await (await Login.SuperAdminAsync()).PutAsync(AdminRoutes.StaffMember(clinic.Id, staff.Id),
            new { fullName = name ?? staff.FullName, isActive, roleIds = new[] { clinic.RoleId(job) } });
        await answer.ShouldBeOkAsync();
        (await answer.Content.ReadAsStringAsync()).ShouldNotContain("stoppedAt", Case.Insensitive, "no answer shows it");
    }

    [Theory]
    [Trait("Case", "STF-025")]
    [InlineData(true)]
    [InlineData(false)]
    public async Task The_moment_a_person_is_stopped_is_kept_until_they_are_started_again(bool isTrial)
    {
        ClinicHandle clinic = await (isTrial ? Data.Clinic().Trial() : Data.Clinic());
        var staff = await Data.Staff(clinic).WithRole("Doctor");
        var other = await Data.Staff(clinic).WithRole("Doctor");
        await SaveAsync(clinic, staff, isActive: true, "Another name");
        (await StoppedAtAsync(staff.Id)).ShouldBe("-", "a save that stops nobody");

        Clock.Advance(TimeSpan.FromMinutes(10));
        var stopped = Text(Now);
        await SaveAsync(clinic, staff, isActive: false);
        (await StoppedAtAsync(staff.Id)).ShouldBe(stopped);

        Clock.Advance(TimeSpan.FromHours(3));
        await SaveAsync(clinic, staff, isActive: false);
        await SaveAsync(clinic, staff, isActive: false, "A third name");
        await SaveAsync(clinic, staff, isActive: false, job: "Assistant");
        (await StoppedAtAsync(staff.Id)).ShouldBe(stopped, "they were stopped already");

        await SaveAsync(clinic, staff, isActive: true);
        (await StoppedAtAsync(staff.Id)).ShouldBe("-", "they work again");

        Clock.Advance(TimeSpan.FromDays(1));
        await SaveAsync(clinic, staff, isActive: false);
        (await StoppedAtAsync(staff.Id)).ShouldBe(Text(Now), "the last stop");
        (await StoppedAtAsync(other.Id)).ShouldBe("-", "nobody stopped them");
    }

    [Fact]
    [Trait("Case", "STF-025")]
    public async Task Whoever_was_stopped_before_the_moment_was_kept_has_none_after_another_save_either()
    {
        var trial = await Data.Clinic().Trial();
        var staff = await Data.Staff(trial).WithRole("Doctor").Inactive();
        await App.OutsideTheApp.ExecuteAsync("""UPDATE "Staff" SET "StoppedAt" = NULL WHERE "Id" = @p0""", staff.Id);

        await SaveAsync(trial, staff, isActive: false, "Another name");

        (await StoppedAtAsync(staff.Id)).ShouldBe("-", "no guess in its place");
    }
}
