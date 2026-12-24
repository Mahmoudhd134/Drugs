using System.Net;
using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Access.Contract;
using ClinicHub.Application.Features.Foundation.Contract;
using ClinicHub.IntegrationTests.Foundation;
using ClinicHub.IntegrationTests.Foundation.TestHost;
using ClinicHub.IntegrationTests.Harness.Assertions;
using ClinicHub.IntegrationTests.Harness.Databases;
using MediatR;
using Shouldly;

namespace ClinicHub.IntegrationTests.Access;

/// <summary>A command that needs its person's PIN (<see cref="IPinConfirmation"/>): until there is one, a temporary proof that is good in a trial clinic only.</summary>
[Collection(FoundationCollection.Name)]
[Trait("Area", "access")]
public class PinProofTests(FoundationAppFixture app) : FoundationTest(app)
{
    private const string Good = "temporary";

    private Task<Result> DiscountAsync(Caller caller, string proof) => Host.AsAsync<ISender, Result>(caller, sender => sender.Send(new ExampleDiscount(proof, "a discount")));

    private Task<Dictionary<string, string>> EverythingAsync() => new EveryTable(App.Factory.ConnectionString).ContentsAsync();

    [Fact]
    [Trait("Case", "STF-021")]
    public async Task In_a_trial_clinic_the_temporary_proof_is_accepted_and_the_act_is_done()
    {
        var trial = await Data.Clinic().Trial();

        (await DiscountAsync(Caller.Of(trial.Owner), Good)).ShouldSucceed();

        (await Host.EntriesAsync(trial.Id)).Select(e => e.Subject).ShouldBe(["a discount"]);
    }

    [Theory]
    [Trait("Case", "STF-021")]
    [InlineData(null)]
    [InlineData("")]
    [InlineData(" ")]
    [InlineData("1234")]
    [InlineData("temporary ")]
    [InlineData("Temporary")]
    public async Task Without_a_proof_or_with_another_text_it_is_refused_and_nothing_is_saved(string proof)
    {
        var trial = await Data.Clinic().Trial();
        var before = await EverythingAsync();

        (await DiscountAsync(Caller.Of(trial.Owner), proof)).ShouldBeRefused(HttpStatusCode.BadRequest, "pinNotConfirmed");

        (await EverythingAsync()).ShouldBe(before, ignoreOrder: true);
    }

    [Fact]
    [Trait("Case", "STF-021")]
    public async Task An_ordinary_clinic_the_template_and_the_platform_refuse_the_temporary_proof_too()
    {
        Caller[] everywhereElse = [Caller.Of((await Data.Clinic()).Owner), await Host.SuperAdminAsync(inTemplate: true), await Host.SuperAdminAsync(inTemplate: false)];
        var before = await EverythingAsync();

        foreach (var caller in everywhereElse)
        {
            (await Host.AsAsync<IPinConfirmation, Result>(caller, pin => pin.CheckAsync(Good, new Sentence("example.discount"))))
                .ShouldBeRefused(HttpStatusCode.BadRequest, "pinNotConfirmed");
            // The act itself isn't released there, which is asked first
            (await DiscountAsync(caller, Good)).IsSuccess.ShouldBeFalse();
        }

        (await EverythingAsync()).ShouldBe(before, ignoreOrder: true);
    }
}
