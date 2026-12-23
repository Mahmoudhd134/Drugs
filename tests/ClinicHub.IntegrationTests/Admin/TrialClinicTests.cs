using System.Net;
using System.Reflection;
using System.Text.Json.Nodes;
using ClinicHub.Domain.Platform;
using ClinicHub.IntegrationTests.Harness.Assertions;
using ClinicHub.IntegrationTests.Harness.Builders;
using ClinicHub.IntegrationTests.Harness.Hosting;
using Microsoft.AspNetCore.Mvc.Controllers;
using Microsoft.AspNetCore.Routing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Npgsql;
using Shouldly;

namespace ClinicHub.IntegrationTests.Admin;

/// <summary>
/// The trial mark of a clinic (clinic-scoping tech § Data model, <c>IsTrial</c>): false unless set at the insert, never
/// changed by a save, never the template's, accepted by no endpoint and told apart by no admin answer.
/// </summary>
[Collection(AdminCollection4.Name)]
[Trait("Area", "admin")]
public class TrialClinicTests(AppFixture app) : IntegrationTest(app)
{
    private const string TemplateNotTrial = "CK_Clinics_TemplateNotTrial";

    private Task<bool> IsTrialAsync(int clinicId) =>
        App.OutsideTheApp.ScalarAsync<bool>("""SELECT "IsTrial" FROM "Clinics" WHERE "Id" = @p0""", clinicId);

    [Fact]
    [Trait("Case", "TRIAL-001")]
    public async Task A_clinic_made_by_the_super_admin_is_no_trial_clinic()
    {
        var admin = await Login.SuperAdminAsync();
        var response = await admin.PostAsync(AdminRoutes.Clinics, Body());
        await response.ShouldBeAsync(HttpStatusCode.Created);

        (await IsTrialAsync((await response.ReadNodeAsync())["id"]!.GetValue<int>())).ShouldBeFalse();
    }

    [Fact]
    [Trait("Case", "TRIAL-002")]
    public async Task The_column_is_required_and_false_by_default()
    {
        const string insert = """INSERT INTO "Clinics" ("Name", "Status", "IsTemplate", "SearchName", "CreatedAt", "UpdatedAt" """;
        var id = await App.OutsideTheApp.ScalarAsync<int>(insert + """) VALUES (@p0, 'active', false, '', now(), now()) RETURNING "Id" """, Unique.Name("By SQL", "عيادة"));
        (await IsTrialAsync(id)).ShouldBeFalse();

        var refused = await Should.ThrowAsync<PostgresException>(() => App.OutsideTheApp.ExecuteAsync(
            insert + """, "IsTrial") VALUES (@p0, 'active', false, '', now(), now(), NULL)""", Unique.Name("By SQL", "عيادة")));
        refused.SqlState.ShouldBe(PostgresErrorCodes.NotNullViolation);
    }

    [Theory]
    [Trait("Case", "TRIAL-003")]
    [Trait("Case", "TRIAL-004")]
    [Trait("Case", "TRIAL-005")]
    [InlineData(false)]
    [InlineData(true)]
    public async Task The_mark_is_stored_at_the_insert_and_a_save_that_changes_it_is_refused(bool trial)
    {
        var clinic = trial ? await Data.Clinic().Trial() : await Data.Clinic();
        (await IsTrialAsync(clinic.Id)).ShouldBe(trial);

        await Should.ThrowAsync<InvalidOperationException>(() => App.QueryDbAsync(async db =>
        {
            var row = await db.Clinics.SingleAsync(c => c.Id == clinic.Id);
            row.IsTrial.ShouldBe(trial);
            db.Entry(row).Property(c => c.IsTrial).CurrentValue = !trial;
            return await db.SaveChangesAsync();
        }));

        (await IsTrialAsync(clinic.Id)).ShouldBe(trial);
    }

    [Theory]
    [Trait("Case", "TRIAL-006")]
    [InlineData(false)]
    [InlineData(true)]
    public async Task Renaming_suspending_activating_and_deleting_keep_the_mark(bool trial)
    {
        var clinic = trial ? await Data.Clinic().Trial() : await Data.Clinic();
        var admin = await Login.SuperAdminAsync();
        foreach (var (method, url, body, status) in new (HttpMethod, string, object, HttpStatusCode)[]
        {
            (HttpMethod.Put, AdminRoutes.Clinic(clinic.Id), new { name = Unique.Name("Renamed", "عيادة") }, HttpStatusCode.OK),
            (HttpMethod.Post, AdminRoutes.Suspend(clinic.Id), null, HttpStatusCode.NoContent),
            (HttpMethod.Post, AdminRoutes.Activate(clinic.Id), null, HttpStatusCode.NoContent),
            (HttpMethod.Delete, AdminRoutes.Clinic(clinic.Id), null, HttpStatusCode.NoContent),
        })
        {
            await (await admin.CallAsync(method, url, body)).ShouldBeAsync(status);
            (await IsTrialAsync(clinic.Id)).ShouldBe(trial, $"{method} {url}");
        }
    }

    [Fact]
    [Trait("Case", "TRIAL-008")]
    [Trait("Case", "TRIAL-009")]
    public async Task The_template_is_never_a_trial_clinic()
    {
        var trial = await Data.Clinic().Trial();

        // A second template breaks the one-template index too: the check constraint comes first
        var inserted = await Should.ThrowAsync<DbUpdateException>(() => App.QueryDbAsync(db =>
        {
            db.Clinics.Add(new Clinic { Name = "Both", IsTemplate = true, IsTrial = true });
            return db.SaveChangesAsync();
        }));
        inserted.InnerException.ShouldBeOfType<PostgresException>().ConstraintName.ShouldBe(TemplateNotTrial);

        foreach (var sql in new[]
        {
            """UPDATE "Clinics" SET "IsTrial" = true WHERE "IsTemplate" """,
            $"""UPDATE "Clinics" SET "IsTemplate" = true WHERE "Id" = {trial.Id}""",
        })
            (await Should.ThrowAsync<PostgresException>(() => App.OutsideTheApp.ExecuteAsync(sql))).ConstraintName.ShouldBe(TemplateNotTrial, sql);
    }

    [Fact]
    [Trait("Case", "TRIAL-010")]
    public async Task IsTrial_in_the_body_of_a_create_is_ignored()
    {
        var admin = await Login.SuperAdminAsync();
        var plain = await CreatedAsync(Body());

        foreach (var spelled in new[] { "isTrial", "IsTrial", "istrial" })
        {
            var outside = Body();
            outside[spelled] = true;
            var inside = Body();
            inside["owner"]![spelled] = true;
            foreach (var body in new[] { outside, inside })
            {
                var created = await CreatedAsync(body);
                created.Select(p => p.Key).ShouldBe(plain.Select(p => p.Key), spelled);
                (await IsTrialAsync(created["id"]!.GetValue<int>())).ShouldBeFalse(body.ToJsonString());
            }
        }

        async Task<JsonObject> CreatedAsync(JsonObject body)
        {
            var response = await admin.PostAsync(AdminRoutes.Clinics, body);
            await response.ShouldBeAsync(HttpStatusCode.Created);
            return (await response.ReadNodeAsync()).AsObject();
        }
    }

    [Theory]
    [Trait("Case", "TRIAL-011")]
    [InlineData(false)]
    [InlineData(true)]
    public async Task IsTrial_in_the_body_of_a_rename_is_ignored(bool trial)
    {
        var clinic = trial ? await Data.Clinic().Trial() : await Data.Clinic();
        var admin = await Login.SuperAdminAsync();
        var name = Unique.Name("Renamed", "عيادة");

        var response = await admin.PutAsync(AdminRoutes.Clinic(clinic.Id), new { name, isTrial = !trial });

        await response.ShouldBeOkAsync();
        (await admin.ClinicAsync(clinic.Id)).Name.ShouldBe(name);
        (await IsTrialAsync(clinic.Id)).ShouldBe(trial);
    }

    [Fact]
    [Trait("Case", "TRIAL-012")]
    public void No_endpoint_has_an_input_named_IsTrial()
    {
        var actions = App.Factory.Services.GetServices<EndpointDataSource>().SelectMany(s => s.Endpoints)
            .Select(e => e.Metadata.GetMetadata<ControllerActionDescriptor>()).Where(a => a is not null).Distinct().ToList();
        actions.Count.ShouldBeGreaterThan(30, "the API's actions");

        var named = actions.SelectMany(action => action.MethodInfo.GetParameters()
                .SelectMany(p => Names(p.ParameterType, []).Prepend(p.Name)).Select(name => (action.DisplayName, name)))
            .ToList();

        named.ShouldContain(x => x.name == "Owner", "the walk reaches the members of a body");
        named.Where(x => string.Equals(x.name, nameof(Clinic.IsTrial), StringComparison.OrdinalIgnoreCase)).ShouldBeEmpty();
    }

    /// <summary>The names of a type's members and of their types', the application's own only.</summary>
    private static IEnumerable<string> Names(Type type, HashSet<Type> seen)
    {
        foreach (var inner in type.IsGenericType ? type.GetGenericArguments() : type.IsArray ? [type.GetElementType()] : [])
            foreach (var name in Names(inner, seen)) yield return name;
        if (type.Namespace?.StartsWith("ClinicHub.", StringComparison.Ordinal) != true || !seen.Add(type)) yield break;
        foreach (var property in type.GetProperties(BindingFlags.Public | BindingFlags.Instance))
        {
            yield return property.Name;
            foreach (var name in Names(property.PropertyType, seen)) yield return name;
        }
    }

    [Fact]
    [Trait("Case", "TRIAL-017")]
    public async Task The_admin_answers_do_not_tell_a_trial_clinic_apart()
    {
        var mark = Unique.Name("Pair", "زوج");
        var ordinary = await Data.Clinic().Named(mark + " 1");
        var trial = await Data.Clinic().Named(mark + " 2").Trial();
        var admin = await Login.SuperAdminAsync();

        var list = (await (await admin.GetAsync($"{AdminRoutes.Clinics}?search={Uri.EscapeDataString(mark)}")).ReadNodeAsync())["items"]!.AsArray();
        list.Count.ShouldBe(2, "both are listed");
        // The rows themselves, not only their keys: they differ in what names the clinic and its time, and in nothing else
        Row(trial.Id).ShouldBe(Row(ordinary.Id));
        foreach (var route in new Func<int, string>[] { AdminRoutes.Clinic, AdminRoutes.Staff })
            Shape(await ReadAsync(route(trial.Id))).ShouldBe(Shape(await ReadAsync(route(ordinary.Id))), route(trial.Id));
        // Other roles and longer lists (ACT-020, ACT-027), in the same fields
        RoleShapes(await ReadAsync(AdminRoutes.Roles(trial.Id))).ShouldBe(RoleShapes(await ReadAsync(AdminRoutes.Roles(ordinary.Id))));

        static List<string> RoleShapes(JsonNode roles)
        {
            roles.AsArray().ShouldNotBeEmpty();
            return roles.AsArray().Select(role => string.Join(",", role!.AsObject().Select(p => $"{p.Key}:{p.Value is JsonArray}"))).Distinct().ToList();
        }

        string Row(int id)
        {
            var row = list.Single(r => r!["id"]!.GetValue<int>() == id)!.DeepClone().AsObject();
            foreach (var own in new[] { "id", "name", "createdAt" }) row.Remove(own).ShouldBeTrue(own);
            return row.ToJsonString();
        }

        async Task<JsonNode> ReadAsync(string url)
        {
            var response = await admin.GetAsync(url);
            (await response.ShouldBeOkAsync()).ShouldNotContain("trial", Case.Insensitive, url);
            return await response.ReadNodeAsync();
        }
    }

    [Fact]
    [Trait("Case", "TRIAL-026")]
    public async Task The_last_active_owner_of_a_trial_clinic_stays()
    {
        var trial = await Data.Clinic().Trial();
        var admin = await Login.SuperAdminAsync();
        var owner = AdminRoutes.StaffMember(trial.Id, trial.Owner.Id);

        await (await admin.PutAsync(owner, new { fullName = trial.Owner.FullName, isActive = false, roleIds = new[] { trial.RoleId("Owner") } }))
            .ShouldBeProblemAsync(HttpStatusCode.Conflict, "lastOwner");
        await (await admin.DeleteAsync(owner)).ShouldBeProblemAsync(HttpStatusCode.Conflict, "lastOwner");
    }

    private static JsonObject Body() => new()
    {
        ["name"] = Unique.Name("Clinic", "عيادة"),
        ["owner"] = new JsonObject { ["phone"] = Unique.Phone(), ["fullName"] = "Owner" },
    };

    /// <summary>The keys of an answer, nested, without its values.</summary>
    private static string Shape(JsonNode node) => node switch
    {
        JsonObject o => "{" + string.Join(",", o.Select(p => $"{p.Key}:{Shape(p.Value)}")) + "}",
        JsonArray a => "[" + string.Join(",", a.Select(Shape)) + "]",
        _ => "",
    };
}
