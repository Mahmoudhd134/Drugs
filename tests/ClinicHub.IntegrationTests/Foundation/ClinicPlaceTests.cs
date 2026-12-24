using System.Net;
using System.Text.Json.Nodes;
using ClinicHub.Application.Common.Abstractions;
using ClinicHub.Application.Features.Platform.Provisioning;
using ClinicHub.Domain.Foundation;
using ClinicHub.IntegrationTests.Admin;
using ClinicHub.IntegrationTests.Foundation.TestHost;
using ClinicHub.IntegrationTests.Harness.Assertions;
using ClinicHub.IntegrationTests.Harness.Builders;
using ClinicHub.IntegrationTests.Harness.Clients;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Shouldly;

namespace ClinicHub.IntegrationTests.Foundation;

/// <summary>The one place every clinic has, which nobody is told of.</summary>
[Collection(FoundationCollection.Name)]
[Trait("Area", "access")]
public class ClinicPlaceTests(FoundationAppFixture app) : FoundationTest(app)
{
    private Task<List<ClinicPlace>> PlacesAsync(int clinicId) =>
        App.QueryDbAsync(db => db.ClinicPlaces.IgnoreQueryFilters().AsNoTracking().Where(p => p.ClinicId == clinicId).ToListAsync());

    [Theory]
    [Trait("Case", "CLIN-001")]
    [InlineData(false)]
    [InlineData(true)]
    public async Task A_new_clinic_has_one_place_without_an_address(bool isTrial)
    {
        var clinic = isTrial ? await Data.Clinic().Trial() : await Data.Clinic();

        var place = (await PlacesAsync(clinic.Id)).ShouldHaveSingleItem();
        (place.IsFirst, place.Address).ShouldBe((true, null));
    }

    [Fact]
    [Trait("Case", "CLIN-001")]
    public async Task The_template_of_a_new_database_has_one_place_too_however_often_the_application_starts()
    {
        var template = await App.TemplateClinicIdAsync();

        var place = (await PlacesAsync(template)).ShouldHaveSingleItem();
        (place.IsFirst, place.Address).ShouldBe((true, null));

        await using var again = App.CreateVariant();
        again.Start();
        (await PlacesAsync(template)).ShouldHaveSingleItem().Id.ShouldBe(place.Id);
    }

    [Theory]
    [Trait("Case", "CLIN-001")]
    [InlineData(false)]
    [InlineData(true)]
    public async Task When_making_the_clinic_fails_neither_it_nor_its_place_is_there(bool isTrial)
    {
        var name = Unique.Name("Fails", "تفشل");
        var phone = Unique.Phone();
        var seeder = new FailsLast();
        await using var variant = App.CreateVariant(services: s => s.AddScoped<IClinicSeeder>(p => seeder.In(p.GetRequiredService<IAppDbContext>())));
        variant.Start();
        Task<int> CountAsync() => App.QueryDbAsync(db => db.ClinicPlaces.IgnoreQueryFilters().CountAsync());
        var before = await CountAsync();

        if (isTrial)
        {
            await using var scope = variant.Services.CreateAsyncScope();
            await Should.ThrowAsync<InvalidOperationException>(() => scope.ServiceProvider.GetRequiredService<ITransactionRunner>().RunAsync(
                token => scope.ServiceProvider.GetRequiredService<IClinicProvisioner>().ProvisionAsync(name, phone, "Owner", isTrial: true, token), _ => true));
        }
        else
        {
            var admin = await Login.On(variant).SuperAdminAsync();
            await (await admin.PostAsync(AdminRoutes.Clinics, new { name, owner = new { phone, fullName = "Owner" } }))
                .ShouldBeProblemAsync(HttpStatusCode.InternalServerError, "unexpected");
        }

        seeder.PlacesSeen.ShouldBe(1, "it was there when the last step failed");
        (await CountAsync()).ShouldBe(before);
        (await App.QueryDbAsync(db => db.Clinics.CountAsync(c => c.Name == name))).ShouldBe(0);
    }

    /// <summary>The last step of making a clinic: looks for its place, then throws.</summary>
    private sealed class FailsLast : IClinicSeeder
    {
        private IAppDbContext db;
        public int? PlacesSeen { get; private set; }
        public int Order => 1000;

        public FailsLast In(IAppDbContext context)
        {
            db = context;
            return this;
        }

        public async Task SeedAsync(ClinicSeedContext context, CancellationToken cancellationToken)
        {
            PlacesSeen = await db.ClinicPlaces.CountAsync(cancellationToken);
            throw new InvalidOperationException("The last step fails.");
        }
    }

    // ---- Nobody is told ----

    /// <summary>The names of every member in the answer, at any depth.</summary>
    private static IEnumerable<string> MembersIn(JsonNode node) => node switch
    {
        JsonObject o => o.SelectMany(m => MembersIn(m.Value).Prepend(m.Key)),
        JsonArray a => a.SelectMany(MembersIn),
        _ => [],
    };

    private static async Task<JsonNode> ShouldTellOfNoPlaceAsync(HttpResponseMessage response)
    {
        await response.ShouldBeOkAsync();
        var answer = await response.ReadNodeAsync();
        MembersIn(answer).ShouldAllBe(name => !name.Contains("place", StringComparison.OrdinalIgnoreCase), $"{response.RequestMessage!.RequestUri}");
        return answer;
    }

    private static void ShouldHaveExactly(JsonNode node, params string[] members) => node.AsObject().Select(m => m.Key).ShouldBe(members, ignoreOrder: true);

    [Fact]
    [Trait("Case", "CLIN-003")]
    public async Task No_answer_tells_of_a_place_and_an_ordinary_clinics_have_the_members_of_before()
    {
        var (trial, ordinary) = (await Data.Clinic().Trial(), await Data.Clinic());
        await Data.Drug(trial);
        await Data.Protocol(ordinary);
        var trialOwner = await Login.OwnerAsync(trial);
        await trialOwner.WriteProfileAsync("عيادة النور", address: "12 شارع النيل");

        foreach (var url in new[]
                 {
                     "/api/v1/me", ProfileApi.Route, "/api/v1/clinic-day", "/api/v1/clinic-setup/lines", $"/api/v1/saved-changes/{Guid.NewGuid()}", "/api/v1/drugs",
                     "/api/v1/protocols",
                 })
            await ShouldTellOfNoPlaceAsync(await trialOwner.GetAsync(url));
        ShouldHaveExactly(await (await trialOwner.GetAsync(ProfileApi.Route)).ReadNodeAsync(), "name", "shortName", "phone", "address", "numbers");

        var client = Anonymous();
        var login = await ShouldTellOfNoPlaceAsync(await client.VerifyOtpAsync(ordinary.Owner.Phone, await Login.CodeAsync(client, ordinary.Owner.Phone)));
        ShouldHaveExactly(login, "accessToken", "expiresAt", "context", "contexts");
        foreach (var url in new[] { "/api/v1/drugs", "/api/v1/protocols" }) await ShouldTellOfNoPlaceAsync(await client.GetAsync(url));
        var me = await ShouldTellOfNoPlaceAsync(await client.GetAsync("/api/v1/me"));
        ShouldHaveExactly(me, "user", "context", "staff", "permissions");
        ShouldHaveExactly(me["user"], "id", "phone", "isSuperAdmin");
        ShouldHaveExactly(me["context"], "type", "clinicId", "clinicName", "isTemplate", "roles");
        ShouldHaveExactly(me["staff"], "id", "fullName");

        var admin = await Login.SuperAdminAsync();
        await ShouldTellOfNoPlaceAsync(await admin.GetAsync("/api/v1/me"));
        await ShouldTellOfNoPlaceAsync(await admin.GetAsync(AdminRoutes.Clinics));
        foreach (var clinic in new[] { trial, ordinary })
        {
            var details = await ShouldTellOfNoPlaceAsync(await admin.GetAsync(AdminRoutes.Clinic(clinic.Id)));
            ShouldHaveExactly(details, "id", "name", "status", "staffCount", "createdAt", "owners");
        }
    }
}
