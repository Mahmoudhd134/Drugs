using System.Net;
using System.Text.RegularExpressions;
using ClinicHub.Api.Shared;
using ClinicHub.Application.Common.Access;
using ClinicHub.Domain.Access;
using ClinicHub.IntegrationTests.Admin;
using ClinicHub.IntegrationTests.Catalog.Migrations;
using ClinicHub.IntegrationTests.Harness.Assertions;
using ClinicHub.IntegrationTests.Harness.Clients;
using ClinicHub.IntegrationTests.Harness.Hosting;
using ClinicHub.UnitTests.TestSupport;
using Microsoft.AspNetCore.Routing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Shouldly;

namespace ClinicHub.IntegrationTests.Access;

/// <summary>Nothing of the new permissions reaches an ordinary clinic, whenever it was made (foundation tech § Summary; access tech § Backend).</summary>
[Collection(AccessCollection3.Name)]
[Trait("Area", "access")]
public class OrdinaryClinicPermissionsTests(AppFixture app) : IntegrationTest(app)
{
    /// <summary>The permissions of <c>/me</c> exactly as they are sent.</summary>
    private static async Task<string> PermissionsJsonAsync(ApiClient client) => (await client.MeNodeAsync())["permissions"]!.ToJsonString();

    private static string JsonOf(IEnumerable<string> keys) => $"[{string.Join(",", keys.Select(k => $"\"{k}\""))}]";

    private Task InsertKeyAsync(int roleId, string key) =>
        App.OutsideTheApp.ExecuteAsync("""INSERT INTO "RolePermissions" ("RoleId", "Permission") VALUES (@p0, @p1)""", roleId, key);

    [Fact]
    [Trait("Case", "ACT-010")]
    public async Task A_start_changes_no_role_role_permission_or_staff_row()
    {
        var clinic = await Data.Clinic();
        await Data.UpdateRoleAsync(clinic, clinic.RoleId("Assistant"), "Reception", Permissions.Drugs.List);
        await Data.UpdateRoleAsync(clinic, clinic.RoleId("Doctor"), "Doctor", Permissions.Prescriptions.Create, Permissions.Protocols.List);
        await Data.Staff(clinic).WithRoles((await Data.Role(clinic)).Id);
        await Data.Staff(clinic).Inactive();
        async Task<List<string>> RowsAsync() =>
            (await TableRows.SnapshotAsync(App)).Where(r => r.Split('=')[0] is "Roles" or "RolePermissions" or "StaffRoles" or "Staff").ToList();
        var before = await RowsAsync();
        before.Count.ShouldBe(4);

        await using var restarted = App.CreateVariant();
        restarted.Start();

        (await RowsAsync()).ShouldBe(before);
    }

    [Fact]
    [Trait("Case", "ACT-011")]
    public async Task Owner_doctor_and_assistant_read_the_permissions_of_before()
    {
        var clinic = await Data.Clinic();

        (await PermissionsJsonAsync(await Login.OwnerAsync(clinic))).ShouldBe(JsonOf(PermissionKeys.CatalogOrder));
        (await PermissionsJsonAsync(await Login.WithRoleAsync(clinic, "Doctor"))).ShouldBe(JsonOf(PermissionKeys.CatalogOrder));
        (await PermissionsJsonAsync(await Login.WithRoleAsync(clinic, "Assistant"))).ShouldBe(JsonOf(PermissionKeys.Assistant));
    }

    [Fact]
    [Trait("Case", "ACT-012")]
    public async Task A_new_clinic_has_the_three_ready_roles_with_the_older_keys_only()
    {
        var clinic = await Data.Clinic();

        (await ReadyRoles.StoredAsync(App, clinic.Id)).ShouldBe(ReadyRoles.OfAnOrdinaryClinic, ignoreOrder: true);
    }

    [Fact]
    [Trait("Case", "ACT-013")]
    public async Task The_super_admin_in_the_template_clinic_has_the_11() =>
        (await PermissionsJsonAsync(await Login.SuperAdminInTemplateAsync())).ShouldBe(JsonOf(PermissionKeys.CatalogOrder));

    [Theory]
    [Trait("Case", "ACT-014")]
    [InlineData]
    [InlineData("drugs.list", "drugs.details")]
    public async Task A_role_with_a_newer_key_is_refused_as_with_an_invented_one_and_nothing_is_saved(params string[] beside)
    {
        var clinic = await Data.Clinic();
        var role = await Data.Role(clinic).WithPermissions(Permissions.Protocols.List);
        var admin = await Login.SuperAdminAsync();
        var before = await TableRows.SnapshotAsync(App);

        foreach (var key in AgreedPermissions.Keys.Skip(11).Append("nope.x"))
        {
            var body = new { name = "Newer", permissions = beside.Append(key).ToArray() };
            foreach (var response in new[] { await admin.PostAsync(AdminRoutes.Roles(clinic.Id), body), await admin.PutAsync(AdminRoutes.Role(clinic.Id, role.Id), body) })
                (await response.ShouldBeProblemAsync(HttpStatusCode.BadRequest, "unknownPermission")).Errors.Select(e => (e.Code, e.Field))
                    .ShouldBe([("unknownPermission", "permissions")], key);
        }

        (await TableRows.SnapshotAsync(App)).ShouldBe(before);
    }

    [Theory]
    [Trait("Case", "ACT-055")]
    [InlineData(Permissions.Patients.List)]
    [InlineData("nope.x")]
    public async Task An_empty_name_and_a_newer_key_are_both_named_as_with_an_invented_key(string key)
    {
        var clinic = await Data.Clinic();
        var role = await Data.Role(clinic).WithPermissions(Permissions.Drugs.List);
        var admin = await Login.SuperAdminAsync();
        var body = new { name = "", permissions = new[] { key } };

        foreach (var response in new[] { await admin.PostAsync(AdminRoutes.Roles(clinic.Id), body), await admin.PutAsync(AdminRoutes.Role(clinic.Id, role.Id), body) })
            (await response.ShouldBeProblemAsync(HttpStatusCode.BadRequest, "nameRequired")).Errors.Select(e => (e.Code, e.Field))
                .ShouldBe([("nameRequired", "name"), ("unknownPermission", "permissions")]);
    }

    [Fact]
    [Trait("Case", "ACT-015")]
    public async Task A_newer_key_written_into_a_role_by_hand_reaches_nobody_and_is_not_shown()
    {
        var clinic = await Data.Clinic();
        var role = await Data.Role(clinic).WithPermissions(Permissions.Drugs.List);
        await InsertKeyAsync(role.Id, Permissions.Patients.List);
        var holder = await Login.StaffAsync(await Data.Staff(clinic).WithRoles(role.Id));

        (await holder.MeAsync()).Permissions.ShouldBe([Permissions.Drugs.List]);
        (await (await Login.SuperAdminAsync()).RolesAsync(clinic.Id)).Single(r => r.Id == role.Id).Permissions.ShouldBe([Permissions.Drugs.List]);
    }

    [Fact]
    [Trait("Case", "ACT-052")]
    public void The_older_endpoints_ask_for_the_permission_of_before()
    {
        // What each answers with and without it: the ACC and ISO cases
        var asked = App.Factory.Services.GetRequiredService<EndpointDataSource>().Endpoints.OfType<RouteEndpoint>()
            .Select(e => (Route: $"{e.Metadata.GetMetadata<HttpMethodMetadata>()?.HttpMethods[0]} /{Regex.Replace(e.RoutePattern.RawText!, @"^/?api/v1/|:\w+(?=\})", "")}",
                Permissions: string.Join(", ", e.Metadata.GetOrderedMetadata<HasPermissionAttribute>().Select(p => p.Permission))))
            .Where(e => e.Permissions.Length > 0).ToDictionary(e => e.Route, e => e.Permissions, StringComparer.OrdinalIgnoreCase);

        foreach (var (route, permission) in CatalogRoutes.PermissionOf)
            asked.GetValueOrDefault(route).ShouldBe(permission, route);
    }
}

/// <summary>A clinic's ready roles as text, <c>name: keys</c>, the keys in their order; the Owner's stores none.</summary>
public static class ReadyRoles
{
    private static string Line(string name, bool isOwner, IEnumerable<string> keys) => $"{name}{(isOwner ? " (owner)" : "")}: {string.Join(", ", keys)}";

    public static readonly IReadOnlyList<string> OfAnOrdinaryClinic =
        [Line("Owner", true, []), Line("Doctor", false, PermissionKeys.CatalogOrder), Line("Assistant", false, PermissionKeys.Assistant)];

    public static readonly IReadOnlyList<string> OfATrialClinic =
        [Line("Owner", true, []), .. new[] { "Manager", "Doctor", "Secretary", "Assistant" }.Select(r => Line(r, false, AgreedPermissions.SuggestedFor(r)))];

    public static async Task<List<string>> StoredAsync(AppFixture app, int clinicId)
    {
        var roles = await app.QueryDbAsync(db => db.Roles.IgnoreQueryFilters().AsNoTracking().Include(r => r.Permissions).Where(r => r.ClinicId == clinicId).ToListAsync());
        // A key outside the agreed ones comes last, so it shows
        static int Place(RolePermission p) => AgreedPermissions.Keys.ToList().IndexOf(p.Permission) is >= 0 and var i ? i : int.MaxValue;
        return roles.Select(r => Line(r.Name, r.IsOwner, r.Permissions.OrderBy(Place).Select(p => p.Permission))).ToList();
    }
}
