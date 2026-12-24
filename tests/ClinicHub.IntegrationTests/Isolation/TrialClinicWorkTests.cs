using System.Net;
using ClinicHub.IntegrationTests.Access;
using ClinicHub.IntegrationTests.Admin;
using ClinicHub.IntegrationTests.Harness.Assertions;
using ClinicHub.IntegrationTests.Harness.Builders;
using ClinicHub.IntegrationTests.Harness.Clients;
using ClinicHub.IntegrationTests.Harness.Hosting;
using Microsoft.EntityFrameworkCore;
using Shouldly;

namespace ClinicHub.IntegrationTests.Isolation;

/// <summary>A trial clinic behaves like any other (clinic-scoping tech § Data model): its rows, its roles, its lockout.</summary>
[Collection(IsolationCollection3.Name)]
[Trait("Area", "isolation")]
public class TrialClinicWorkTests(AppFixture app) : IntegrationTest(app)
{
    private async Task<ClinicHandle> ClinicAsync(bool trial) => trial ? await Data.Clinic().Trial() : await Data.Clinic();

    [Theory]
    [Trait("Case", "TRIAL-020")]
    [Trait("Case", "TRIAL-021")]
    [Trait("Case", "TRIAL-022")]
    [InlineData(true, false)]
    [InlineData(false, true)]
    [InlineData(true, true)]
    public async Task One_clinic_never_reaches_the_others_rows(bool callerIsTrial, bool otherIsTrial)
    {
        var mine = await ClinicAsync(callerIsTrial);
        var other = await ClinicAsync(otherIsTrial);
        var myRows = await CatalogRoutes.TargetAsync(Data, mine);
        var rows = await CatalogRoutes.TargetAsync(Data, other);
        var caller = await Login.OwnerAsync(mine);
        var before = await RowsAsync(other.Id);

        var drugs = (await caller.DrugsAsync()).Items.Select(d => d.Id).ToList();
        drugs.ShouldContain(myRows.DrugId);
        drugs.ShouldNotContain(rows.DrugId);
        drugs.ShouldNotContain(rows.ProtocolDrugId);
        var protocols = (await caller.ProtocolsAsync()).Select(p => p.Id).ToList();
        protocols.ShouldContain(myRows.ProtocolId);
        protocols.ShouldNotContain(rows.ProtocolId);

        // The caller's own drug in the bodies, so only the other clinic's id can be refused
        var target = rows with { ProtocolDrugId = myRows.ProtocolDrugId };
        foreach (var endpoint in new[] { "GET /drugs/{id}", "PUT /drugs/{id}", "DELETE /drugs/{id}", "GET /protocols/{id}", "PUT /protocols/{id}", "DELETE /protocols/{id}" })
            await (await CatalogRoutes.CallAsync(caller, endpoint, target)).ShouldBeProblemAsync(HttpStatusCode.NotFound, "notFound");
        await (await caller.PostAsync("/api/v1/protocols", CatalogRoutes.ProtocolBody(rows.DrugId))).ShouldBeProblemAsync(HttpStatusCode.BadRequest, "drugNotFound");
        (await RowsAsync(other.Id)).ShouldBe(before, "nothing of the other clinic changed");
    }

    private Task<List<string>> RowsAsync(int clinicId) => App.QueryDbAsync(async db =>
        (await db.Drugs.IgnoreQueryFilters().Where(d => d.ClinicId == clinicId).Select(d => d.Id + d.Name + d.UpdatedAt).ToListAsync())
        .Concat(await db.Protocols.IgnoreQueryFilters().Where(p => p.ClinicId == clinicId).Select(p => p.Id + p.Name + p.UpdatedAt).ToListAsync())
        .Order(StringComparer.Ordinal).ToList());

    [Fact]
    [Trait("Case", "TRIAL-023")]
    public async Task The_older_permissions_allow_and_refuse_in_a_trial_clinic_what_they_do_in_any()
    {
        var trial = await Data.Clinic().Trial();
        var rows = await CatalogRoutes.TargetAsync(Data, trial);
        var owner = await Login.OwnerAsync(trial);
        var noDeletes = await Login.WithPermissionsAsync(trial, [.. PermissionKeys.Assistant]);

        (await owner.MeAsync()).Permissions.Take(11).ShouldBe(PermissionKeys.CatalogOrder);
        (await noDeletes.MeAsync()).Permissions.ShouldBe(PermissionKeys.Assistant);
        await (await CatalogRoutes.CallAsync(noDeletes, "PUT /drugs/{id}", rows)).ShouldBeOkAsync();
        foreach (var delete in new[] { "DELETE /protocols/{id}", "DELETE /drugs/{id}" })
        {
            await (await CatalogRoutes.CallAsync(noDeletes, delete, rows)).ShouldBeProblemAsync(HttpStatusCode.Forbidden, "forbidden");
            await (await CatalogRoutes.CallAsync(owner, delete, rows)).ShouldBeAsync(HttpStatusCode.NoContent);
        }
    }

    [Fact]
    [Trait("Case", "TRIAL-024")]
    public async Task A_trial_clinic_sees_the_shared_drugs_read_only()
    {
        var trial = await Data.Clinic().Trial();
        var shared = await Data.Shared("VIGAMOX 0.5% EYE DROPS 5 ML");
        var owner = await Login.OwnerAsync(trial);
        var target = new CatalogTarget(shared.Id, 0, 0);

        await (await CatalogRoutes.CallAsync(owner, "GET /drugs/{id}", target)).ShouldBeOkAsync();
        foreach (var write in new[] { "PUT /drugs/{id}", "DELETE /drugs/{id}" })
            await (await CatalogRoutes.CallAsync(owner, write, target)).ShouldBeProblemAsync(HttpStatusCode.Conflict, "sharedDrugReadOnly");
    }

    [Theory]
    [Trait("Case", "TRIAL-025")]
    [InlineData(true)]
    [InlineData(false)]
    public async Task Suspended_or_deleted_its_staff_are_refused_at_their_next_request(bool suspended)
    {
        var trial = await Data.Clinic().Trial();
        var owner = await Login.OwnerAsync(trial);
        await (await owner.GetAsync("/api/v1/drugs")).ShouldBeOkAsync();

        if (suspended) await Data.SuspendClinicAsync(trial);
        else await Data.DeleteClinicAsync(trial);

        await (await owner.GetAsync("/api/v1/drugs")).ShouldBeProblemAsync(HttpStatusCode.Forbidden, suspended ? "clinicSuspended" : "noAccess");
    }
}
