using System.Net;
using System.Security.Claims;
using System.Text.Json.Nodes;
using ClinicHub.Application.Common.Abstractions;
using ClinicHub.Application.Features.Attachments.Contract;
using ClinicHub.Application.Features.Foundation.Looks;
using ClinicHub.Domain.Foundation;
using ClinicHub.Infrastructure.Identity;
using ClinicHub.IntegrationTests.Attachments.TestHost;
using ClinicHub.IntegrationTests.Foundation.TestHost;
using ClinicHub.IntegrationTests.Harness.Assertions;
using ClinicHub.IntegrationTests.Harness.Builders;
using ClinicHub.IntegrationTests.Harness.Clients;
using ClinicHub.IntegrationTests.Harness.Hosting;
using ClinicHub.IntegrationTests.Operations.TestHost;
using Microsoft.AspNetCore.Http;
using Shouldly;

namespace ClinicHub.IntegrationTests.Foundation;

/// <summary>A trial clinic's look (foundation tech § The look): the choice alone, given to its own people alone, and its logo.</summary>
[Collection(FoundationCollection.Name)]
[Trait("Area", "access")]
public class ClinicLookTests(FoundationAppFixture app) : IntegrationTest(app)
{
    private const string Colour = "#C8102E";

    /// <summary>What the clinic chose. No screen writes it yet.</summary>
    private Task ChooseAsync(int clinicId, string theme = "nabd", string colour = Colour, Guid? logoId = null) =>
        App.Factory.InScopeAsync(clinicId, async services =>
        {
            var db = services.Get<IAppDbContext>();
            db.ClinicLooks.Add(new ClinicLook { Theme = theme, Color = colour, LogoId = logoId });
            await db.SaveChangesAsync();
        });

    private async Task<Guid> StoreLogoAsync(ClinicHandle clinic, byte[] bytes) =>
        (await App.Factory.InScopeAsync(clinic.Id, services =>
        {
            var claims = new[] { new Claim(AuthClaims.UserId, clinic.Owner.UserId.ToString()) };
            services.Get<IHttpContextAccessor>().HttpContext = new DefaultHttpContext { User = new ClaimsPrincipal(new ClaimsIdentity(claims, "Test")) };
            return services.Get<IAttachmentService>().AddAsync(ClinicLogo.OwnerOf(clinic.Id), new AttachmentUpload("logo.png", () => new MemoryStream(bytes)));
        })).ShouldSucceed().Id;

    private static string Logo(Guid id) => $"/api/v1/clinic-look/logo/{id}";

    /// <summary>The context of the four answers that say where the person is.</summary>
    private async Task<List<(string Answer, JsonObject Context)>> ContextsAsync(string phone, int? clinicId)
    {
        var client = Anonymous();
        var answers = new List<(string Name, HttpResponseMessage Response)>
        {
            ("login", await client.VerifyOtpAsync(phone, await Login.CodeAsync(client, phone))),
            ("switch", await client.SwitchContextAsync(clinicId is null ? "platform" : "clinic", clinicId)),
            ("refresh", await client.RefreshAsync()),
            ("me", await client.GetAsync("/api/v1/me")),
        };
        var found = new List<(string, JsonObject)>();
        foreach (var (name, response) in answers)
        {
            await response.ShouldBeOkAsync();
            var node = await response.ReadNodeAsync();
            // The list of places to go to never says how they look
            if (node["contexts"] is JsonArray all) all.ShouldAllBe(c => !c.AsObject().ContainsKey("look"), name);
            // At login a person with several places is in none yet
            if (node["context"] is JsonObject context) found.Add((name, context));
        }
        found.Select(x => x.Item1).ShouldBe(["login", "switch", "refresh", "me"], ignoreOrder: true);
        return found;
    }

    [Fact]
    [Trait("Tier", "Smoke")]
    [Trait("Case", "LOOK-051")]
    [Trait("Case", "LOOK-052")]
    public async Task Every_answer_that_says_where_a_person_is_carries_the_clinics_choice_and_no_shade()
    {
        var clinic = await Data.Clinic().Trial();
        var logoId = Guid.NewGuid();
        await ChooseAsync(clinic.Id, logoId: logoId);

        foreach (var (answer, context) in await ContextsAsync(clinic.Owner.Phone, clinic.Id))
            context["look"].ShouldNotBeNull(answer).ToJsonString().ShouldBe($$"""{"theme":"nabd","color":"{{Colour}}","logoId":"{{logoId}}"}""", answer);
    }

    [Fact]
    [Trait("Case", "LOOK-052")]
    public async Task What_a_clinic_did_not_choose_is_left_out()
    {
        var (chose, nothing) = (await Data.Clinic().Trial(), await Data.Clinic().Trial());
        await ChooseAsync(chose.Id, colour: null);

        foreach (var (answer, context) in await ContextsAsync(chose.Owner.Phone, chose.Id))
            context["look"].ShouldNotBeNull(answer).ToJsonString().ShouldBe("""{"theme":"nabd"}""", answer);
        foreach (var (answer, context) in await ContextsAsync(nothing.Owner.Phone, nothing.Id))
            context.ContainsKey("look").ShouldBeFalse(answer);
    }

    [Theory]
    [Trait("Case", "LOOK-052")]
    [InlineData("ordinary")]
    [InlineData("template")]
    [InlineData("platform")]
    public async Task An_ordinary_clinic_also_one_with_a_choice_the_template_and_the_platform_have_no_look(string place)
    {
        var clinic = await Data.Clinic();
        await Login.ClearCodesAsync(App.SuperAdminPhone);
        var (phone, clinicId) = place switch
        {
            "ordinary" => (clinic.Owner.Phone, (int?)clinic.Id),
            "template" => (App.SuperAdminPhone, await App.TemplateClinicIdAsync()),
            _ => (App.SuperAdminPhone, null),
        };
        if (place == "ordinary") await ChooseAsync(clinic.Id);

        var client = Anonymous();
        await (await client.VerifyOtpAsync(phone, await Login.CodeAsync(client, phone))).ShouldBeOkAsync();
        foreach (var response in new[]
                 {
                     await client.SwitchContextAsync(clinicId is null ? "platform" : "clinic", clinicId), await client.RefreshAsync(), await client.GetAsync("/api/v1/me"),
                 })
        {
            await response.ShouldBeOkAsync();
            (await response.ReadNodeAsync())["context"].ShouldNotBeNull().AsObject().ContainsKey("look").ShouldBeFalse();
        }
    }

    [Fact]
    [Trait("Case", "LOOK-053")]
    public async Task A_person_in_two_trial_clinics_gets_the_look_of_the_one_they_are_in()
    {
        var phone = Unique.Phone();
        var a = await Data.Clinic().Trial().OwnedBy(phone);
        var b = await Data.Clinic().Trial().OwnedBy(phone);
        await ChooseAsync(a.Id, theme: "nabd", colour: Colour);
        await ChooseAsync(b.Id, theme: "nasim", colour: "#07495D");
        var client = Anonymous();
        await (await client.VerifyOtpAsync(phone, await Login.CodeAsync(client, phone))).ShouldBeOkAsync();

        foreach (var (clinic, look) in new[] { (a, $$"""{"theme":"nabd","color":"{{Colour}}"}"""), (b, """{"theme":"nasim","color":"#07495D"}"""), (a, $$"""{"theme":"nabd","color":"{{Colour}}"}""") })
        {
            (await (await client.SwitchContextAsync("clinic", clinic.Id)).ReadNodeAsync())["context"]["look"].ToJsonString().ShouldBe(look);
            (await (await client.GetAsync("/api/v1/me")).ReadNodeAsync())["context"]["look"].ToJsonString().ShouldBe(look);
        }
    }

    [Fact]
    [Trait("Case", "LOOK-088")]
    public async Task A_member_without_any_permission_gets_the_logo_as_it_was_stored_and_never_cached_or_opened_as_a_page()
    {
        var clinic = await Data.Clinic().Trial();
        var bytes = FileSamples.Png();
        var logoId = await StoreLogoAsync(clinic, bytes);
        await ChooseAsync(clinic.Id, logoId: logoId);
        var member = await Login.WithPermissionsAsync(clinic);

        var response = await member.GetAsync(Logo(logoId));

        await response.ShouldBeOkAsync();
        (await response.Content.ReadAsByteArrayAsync()).ShouldBe(bytes);
        response.Content.Headers.ContentType.ShouldNotBeNull().MediaType.ShouldBe("image/png");
        response.Content.Headers.ContentDisposition.ShouldNotBeNull().DispositionType.ShouldBe("attachment");
        response.Headers.GetValues("X-Content-Type-Options").ShouldBe(["nosniff"]);
        response.Headers.CacheControl.ShouldNotBeNull().NoStore.ShouldBeTrue();
        response.Headers.CacheControl.Private.ShouldBeTrue();
    }

    [Fact]
    [Trait("Case", "LOOK-053")]
    [Trait("Case", "LOOK-088")]
    public async Task Another_clinics_logo_a_former_one_none_and_an_ordinary_clinics_are_the_same_not_found()
    {
        var (a, b, without, ordinary) = (await Data.Clinic().Trial(), await Data.Clinic().Trial(), await Data.Clinic().Trial(), await Data.Clinic());
        var logos = new Dictionary<int, Guid>();
        var former = await StoreLogoAsync(a, FileSamples.Png());
        foreach (var clinic in new[] { a, b, ordinary })
            await ChooseAsync(clinic.Id, logoId: logos[clinic.Id] = await StoreLogoAsync(clinic, FileSamples.Png()));

        var answers = new List<string>();
        foreach (var (clinic, id) in new[] { (a, logos[b.Id]), (a, former), (a, Guid.NewGuid()), (without, logos[a.Id]), (ordinary, logos[ordinary.Id]) })
        {
            var response = await (await Login.StaffAsync(clinic.Owner)).GetAsync(Logo(id));
            await response.ShouldBeProblemAsync(HttpStatusCode.NotFound, "notFound");
            var problem = (await response.ReadNodeAsync()).AsObject();
            problem.Remove("traceId");
            problem.Remove("instance");
            answers.Add(problem.ToJsonString());
        }
        answers.Distinct().ShouldHaveSingleItem();
        await (await Anonymous().GetAsync(Logo(logos[a.Id]))).ShouldBeProblemAsync(HttpStatusCode.Unauthorized, "unauthorized");
    }
}
