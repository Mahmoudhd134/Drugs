using System.Text.Json.Nodes;
using ClinicHub.IntegrationTests.Harness.Assertions;
using ClinicHub.IntegrationTests.Harness.Builders;
using ClinicHub.IntegrationTests.Harness.Clients;
using ClinicHub.IntegrationTests.Harness.Hosting;
using Shouldly;

namespace ClinicHub.IntegrationTests.Auth;

/// <summary>
/// <c>isTrial</c> in the context answers (auth tech § API): <c>true</c> for a trial clinic, and no such key for any other
/// context, in the five answers that carry one: verify, contexts, the switch, refresh and <c>/me</c>.
/// </summary>
[Collection(AuthCollection6.Name)]
[Trait("Area", "auth")]
public class TrialContextTests(AppFixture app) : IntegrationTest(app)
{
    private static readonly string[] ClinicKeys = ["clinicId", "clinicName", "isTemplate", "roles", "type"];

    /// <summary>Every context object of the five answers, for a user who then works in <paramref name="clinicId"/> (null: the platform).</summary>
    private async Task<List<(string Answer, JsonObject Context)>> ContextsAsync(string phone, int? clinicId)
    {
        var found = new List<(string, JsonObject)>();
        var client = Anonymous();
        await AddAsync("verify", await client.VerifyOtpAsync(phone, await Login.CodeAsync(client, phone)));
        await AddAsync("contexts", await client.GetAsync("/api/v1/auth/contexts"));
        await AddAsync("switch", await client.SwitchContextAsync(clinicId is null ? "platform" : "clinic", clinicId));
        await AddAsync("refresh", await client.RefreshAsync());
        await AddAsync("me", await client.GetAsync("/api/v1/me"));
        foreach (var answer in new[] { "verify", "contexts", "switch", "refresh", "me" })
            found.ShouldContain(x => x.Item1 == answer, "a context in every answer");
        return found;

        async Task AddAsync(string answer, HttpResponseMessage response)
        {
            await response.ShouldBeOkAsync();
            var node = await response.ReadNodeAsync();
            if (node is JsonArray list) found.AddRange(list.Select(c => (answer, c!.AsObject())));
            else
            {
                if (node["context"] is JsonObject current) found.Add((answer, current));
                if (node["contexts"] is JsonArray all) found.AddRange(all.Select(c => (answer, c!.AsObject())));
            }
        }
    }

    private static string[] Keys(JsonObject context) => context.Select(p => p.Key).Order(StringComparer.Ordinal).ToArray();

    [Fact]
    [Trait("Case", "TRIAL-013")]
    [Trait("Case", "TRIAL-014")]
    public async Task An_ordinary_clinics_context_has_the_keys_it_had()
    {
        var clinic = await Data.Clinic();

        foreach (var (answer, context) in await ContextsAsync(clinic.Owner.Phone, clinic.Id))
        {
            Keys(context).ShouldBe(ClinicKeys, answer);
            context["isTemplate"]!.GetValue<bool>().ShouldBeFalse(answer);
        }
    }

    [Theory]
    [Trait("Case", "TRIAL-014")]
    [InlineData(true)]
    [InlineData(false)]
    public async Task The_template_and_platform_contexts_have_the_keys_they_had(bool inTemplate)
    {
        var templateId = await App.TemplateClinicIdAsync();
        await Login.ClearCodesAsync(App.SuperAdminPhone);

        var contexts = await ContextsAsync(App.SuperAdminPhone, inTemplate ? templateId : null);

        contexts.ShouldContain(x => x.Context["type"]!.GetValue<string>() == "platform");
        contexts.ShouldContain(x => x.Context.ContainsKey("clinicId") && x.Context["isTemplate"]!.GetValue<bool>());
        foreach (var (answer, context) in contexts)
            Keys(context).ShouldBe(context["type"]!.GetValue<string>() == "platform" ? ["type"] : ClinicKeys, answer);
    }

    [Fact]
    [Trait("Case", "TRIAL-015")]
    public async Task A_trial_clinics_context_also_has_isTrial_true()
    {
        var trial = await Data.Clinic().Trial();

        foreach (var (answer, context) in await ContextsAsync(trial.Owner.Phone, trial.Id))
        {
            Keys(context).ShouldBe([.. ClinicKeys.Append("isTrial").Order(StringComparer.Ordinal)], answer);
            context["isTrial"]!.GetValue<bool>().ShouldBeTrue(answer);
            context["isTemplate"]!.GetValue<bool>().ShouldBeFalse(answer);
            context["clinicId"]!.GetValue<int>().ShouldBe(trial.Id, answer);
        }
    }

    [Fact]
    [Trait("Case", "TRIAL-016")]
    public async Task With_both_kinds_only_the_trial_one_carries_the_mark_and_the_list_stays_by_name()
    {
        var phone = Unique.Phone();
        var last = await Data.Clinic().Named(Unique.Name("Zeta", "ز")).OwnedBy(phone);
        var trial = await Data.Clinic().Named(Unique.Name("Mid", "م")).OwnedBy(phone).Trial();
        var first = await Data.Clinic().Named(Unique.Name("Alpha", "أ")).OwnedBy(phone);

        var contexts = await ContextsAsync(phone, first.Id);

        contexts.Where(x => x.Answer == "contexts").Select(x => x.Context["clinicId"]!.GetValue<int>()).ShouldBe([first.Id, trial.Id, last.Id]);
        foreach (var (answer, context) in contexts)
            context.ContainsKey("isTrial").ShouldBe(context["clinicId"]!.GetValue<int>() == trial.Id, answer);
    }
}
