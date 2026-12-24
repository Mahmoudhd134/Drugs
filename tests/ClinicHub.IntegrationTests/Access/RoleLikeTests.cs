using ClinicHub.Application.Common.Access;
using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Access.Contract;
using ClinicHub.IntegrationTests.Catalog.Migrations;
using ClinicHub.IntegrationTests.Foundation;
using ClinicHub.IntegrationTests.Foundation.TestHost;
using ClinicHub.IntegrationTests.Harness.Assertions;
using ClinicHub.IntegrationTests.Harness.Builders;
using Microsoft.EntityFrameworkCore;
using Shouldly;

namespace ClinicHub.IntegrationTests.Access;

/// <summary>Which ready job a clinic's job is like: said when it is made, never read from its name.</summary>
[Collection(FoundationCollection.Name)]
[Trait("Area", "access")]
public class RoleLikeTests(FoundationAppFixture app) : FoundationTest(app)
{
    /// <summary>The clinic's jobs as <c>name: like</c>, sorted; <c>-</c> = like nothing.</summary>
    private async Task<List<string>> LikesAsync(ClinicHandle clinic) =>
        (await App.QueryDbAsync(db => db.Roles.IgnoreQueryFilters().AsNoTracking().Where(r => r.ClinicId == clinic.Id).Select(r => $"{r.Name}: {r.Like ?? "-"}").ToListAsync()))
        .Order(StringComparer.Ordinal).ToList();

    [Fact]
    [Trait("Case", "STF-001")]
    public async Task In_a_new_trial_clinic_each_of_the_five_says_it_in_an_ordinary_one_the_owners_alone()
    {
        (await LikesAsync(await Data.Clinic().Trial())).ShouldBe(["Assistant: assistant", "Doctor: doctor", "Manager: manager", "Owner: owner", "Secretary: secretary"]);
        (await LikesAsync(await Data.Clinic())).ShouldBe(["Assistant: -", "Doctor: -", "Owner: owner"]);
    }

    [Fact]
    [Trait("Case", "STF-001")]
    public async Task A_job_someone_makes_is_like_nothing_and_a_new_name_changes_nothing_of_it()
    {
        var (trial, ordinary) = (await Data.Clinic().Trial(), await Data.Clinic());
        // Its own new name first, so that the made one can take the ready one's
        await Data.UpdateRoleAsync(trial, trial.RoleId("Secretary"), "Evening desk", Permissions.Patients.List);
        await Data.Role(trial).Named("Secretary");
        var renamed = await Data.Role(trial).Named("Night shift");
        await Data.UpdateRoleAsync(trial, renamed.Id, "Second manager", Permissions.Patients.List);
        await Data.Role(ordinary).Named("Manager");
        await Data.UpdateRoleAsync(ordinary, ordinary.RoleId("Doctor"), "Secretary", Permissions.Drugs.List);

        (await LikesAsync(trial)).ShouldBe(
            ["Assistant: assistant", "Doctor: doctor", "Evening desk: secretary", "Manager: manager", "Owner: owner", "Second manager: -", "Secretary: -"]);
        (await LikesAsync(ordinary)).ShouldBe(["Assistant: -", "Manager: -", "Owner: owner", "Secretary: -"]);
    }

    [Fact]
    [Trait("Case", "STF-003")]
    public async Task What_a_feature_suggests_goes_by_what_a_job_is_like_and_gives_nobody_anything()
    {
        var trial = await Data.Clinic().Trial();
        await Data.Clinic().Trial();
        async Task<int> JobAsync(string name, string like)
        {
            var role = await Data.Role(trial).Named(name).WithPermissions(Permissions.Bookings.DayList);
            await App.OutsideTheApp.ExecuteAsync("""UPDATE "Roles" SET "Like" = @p0 WHERE "Id" = @p1""", like, role.Id);
            return role.Id;
        }
        var evening = await JobAsync("مشرف مسائي", "manager");
        var first = await JobAsync("المدير الأول", null);
        var desk = await JobAsync("استقبال مسائي", "secretary");
        var before = await TableRows.SnapshotAsync(App);

        var suggested = (await Host.AsAsync<ISoldFeatures, Result<IReadOnlyList<JobSuggestion>>>(
            Caller.Of(trial.Owner), sold => sold.SuggestAsync(Feature.StaffAndPermissions))).ShouldSucceed();

        JobSuggestion Of(int id) => suggested.Single(s => s.RoleId == id);
        (Of(evening).Name, Of(evening).Like).ShouldBe(("مشرف مسائي", ReadyJob.Manager));
        Of(evening).Keys.ShouldBe(["staff.add", "staff.changeJob", "staff.editJobs"], ignoreOrder: true);
        (Of(first).Name, Of(first).Like).ShouldBe(("المدير الأول", null));
        Of(first).Keys.ShouldBeEmpty();
        Of(desk).Like.ShouldBe(ReadyJob.Secretary);
        Of(desk).Keys.ShouldBeEmpty();
        suggested.Select(s => s.RoleId).ShouldBe(trial.RoleIds.Values.Concat([evening, first, desk]), ignoreOrder: true, "every job of this clinic and of no other");
        (await TableRows.SnapshotAsync(App)).ShouldBe(before);
    }
}
