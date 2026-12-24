using System.Net;
using ClinicHub.Application.Common.Access;
using ClinicHub.Application.Features.Access.Roles;
using ClinicHub.IntegrationTests.Admin;
using ClinicHub.IntegrationTests.Harness.Assertions;
using ClinicHub.IntegrationTests.Harness.Builders;
using ClinicHub.IntegrationTests.Harness.Clients;
using ClinicHub.IntegrationTests.Harness.Hosting;
using ClinicHub.UnitTests.TestSupport;
using Shouldly;

namespace ClinicHub.IntegrationTests.Access;

/// <summary>The permissions and ready roles of a trial clinic (foundation tech § Features, permissions, words).</summary>
[Collection(AccessCollection4.Name)]
[Trait("Area", "access")]
public class TrialClinicRolesTests(AppFixture app) : IntegrationTest(app)
{
    [Fact]
    [Trait("Case", "ACT-020")]
    public async Task A_trial_clinic_has_the_five_ready_roles_with_their_suggestions_and_an_ordinary_one_its_three()
    {
        var (trial, ordinary) = (await Data.Clinic().Trial(), await Data.Clinic());

        (await ReadyRoles.StoredAsync(App, trial.Id)).ShouldBe(ReadyRoles.OfATrialClinic, ignoreOrder: true);
        (await ReadyRoles.StoredAsync(App, ordinary.Id)).ShouldBe(ReadyRoles.OfAnOrdinaryClinic, ignoreOrder: true);
    }

    [Fact]
    [Trait("Case", "ACT-021")]
    public async Task The_owner_holds_every_registered_key_and_stores_none()
    {
        var trial = await Data.Clinic().Trial();

        (await (await Login.OwnerAsync(trial)).MeAsync()).Permissions.ShouldBe(AgreedPermissions.Keys);
        // None is written down for the Owner, so a key registered later is theirs with no data changed
        (await ReadyRoles.StoredAsync(App, trial.Id)).ShouldContain("Owner (owner): ");
    }

    [Fact]
    [Trait("Case", "ACT-022")]
    public async Task The_ready_assistant_has_the_5_new_keys_and_none_of_the_11()
    {
        var assistant = await Login.WithRoleAsync(await Data.Clinic().Trial(), "Assistant");

        (await assistant.MeAsync()).Permissions.ShouldBe(["prescriptions.reprint", "files.upload", "visits.prepare", "bookings.dayList", "bookings.queue"]);
        await (await assistant.GetAsync("/api/v1/drugs")).ShouldBeProblemAsync(HttpStatusCode.Forbidden, "forbidden");
    }

    [Fact]
    [Trait("Case", "ACT-023")]
    public async Task A_role_may_hold_any_registered_key_and_no_invented_one()
    {
        var trial = await Data.Clinic().Trial();
        var admin = await Login.SuperAdminAsync();

        var response = await admin.PostAsync(AdminRoutes.Roles(trial.Id), new { name = "Every key", permissions = AgreedPermissions.Keys });
        await response.ShouldBeAsync(HttpStatusCode.Created);
        (await response.ReadAsync<RoleDto>()).Permissions.ShouldBe(AgreedPermissions.Keys);
        (await ReadyRoles.StoredAsync(App, trial.Id)).ShouldContain($"Every key: {string.Join(", ", AgreedPermissions.Keys)}");

        await (await admin.PostAsync(AdminRoutes.Roles(trial.Id), new { name = "Invented", permissions = new[] { "patients.list", "patients.invented" } }))
            .ShouldBeProblemAsync(HttpStatusCode.BadRequest, "unknownPermission");
    }

    [Fact]
    [Trait("Case", "ACT-025")]
    public async Task Staff_of_a_trial_and_an_ordinary_clinic_have_each_clinics_own_set()
    {
        var (trial, ordinary) = (await Data.Clinic().Trial(), await Data.Clinic());
        var phone = Unique.Phone();
        var role = await Data.Role(trial).WithPermissions(Permissions.Patients.Edit);
        var inTrial = await Data.Staff(trial).WithPhone(phone).WithRoles(role.Id);
        await Data.Staff(ordinary).WithPhone(phone).WithRole("Assistant");
        var person = await Login.StaffAsync(inTrial);

        foreach (var _ in new[] { "there and back", "again" })
        {
            await person.EnterClinicAsync(trial.Id);
            (await person.MeAsync()).Permissions.ShouldBe(["patients.list", "patients.edit"]);
            await person.EnterClinicAsync(ordinary.Id);
            (await person.MeAsync()).Permissions.ShouldBe(PermissionKeys.Assistant);
        }
    }

    [Fact]
    [Trait("Case", "ACT-026")]
    public async Task A_changed_role_applies_at_its_holders_next_request()
    {
        var trial = await Data.Clinic().Trial();
        var role = await Data.Role(trial).WithPermissions(Permissions.Drugs.List, Permissions.Bookings.DayList);
        var holder = await Login.StaffAsync(await Data.Staff(trial).WithRoles(role.Id));
        await CacheProofs.RoleEntryCachedAsync(App, holder, role.Id);

        await Data.UpdateRoleAsync(trial, role.Id, role.Name, Permissions.Files.Read);

        await (await holder.GetAsync("/api/v1/drugs")).ShouldBeProblemAsync(HttpStatusCode.Forbidden, "forbidden");
        (await holder.MeAsync()).Permissions.ShouldBe(["files.read"]);
    }

    [Fact]
    [Trait("Case", "ACT-027")]
    public async Task The_permission_list_stays_the_11_and_the_roles_answer_carries_the_clinics_own()
    {
        var (trial, ordinary) = (await Data.Clinic().Trial(), await Data.Clinic());
        var admin = await Login.SuperAdminAsync();

        foreach (var client in new[] { admin, await Login.OwnerAsync(trial), await Login.OwnerAsync(ordinary) })
        {
            var response = await client.GetAsync("/api/v1/permissions");
            await response.ShouldBeOkAsync();
            (await response.ReadNodeAsync()).AsArray().Select(p => (string)p!["key"]).ShouldBe(PermissionKeys.CatalogOrder);
        }
        (await admin.RolesAsync(trial.Id)).Single(r => r.IsOwner).Permissions.ShouldBe(AgreedPermissions.Keys);
        (await admin.RolesAsync(ordinary.Id)).Single(r => r.IsOwner).Permissions.ShouldBe(PermissionKeys.CatalogOrder);
    }
}
