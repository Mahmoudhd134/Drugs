using System.Net;
using ClinicHub.Application.Features.Identity.Login.Commands.RequestOtp;
using ClinicHub.Application.Features.Operations.Contract;
using ClinicHub.IntegrationTests.Auth;
using ClinicHub.IntegrationTests.Harness.Assertions;
using ClinicHub.IntegrationTests.Harness.Builders;
using ClinicHub.IntegrationTests.Harness.Clients;
using ClinicHub.IntegrationTests.Harness.Hosting;
using ClinicHub.IntegrationTests.Operations.TestHost;
using Microsoft.EntityFrameworkCore;
using Shouldly;

namespace ClinicHub.IntegrationTests.Operations;

/// <summary>Today's login is the same in a trial copy and in a real one, and <see cref="IAttempts"/> gives its limits (Testing: 60 s between codes, 5 an hour, 5 wrong tries).</summary>
[Collection(OperationsCollection.Name)]
[Trait("Area", "operations")]
public class LoginAndAttemptsTests(OperationsAppFixture app) : IntegrationTest(app)
{
    private static async Task<string> CodeAsync(ClinicHubFactory copy, string phone) =>
        (await (await new ApiClient(copy).RequestOtpAsync(phone)).ReadAsync<OtpRequestResponse>()).DevCode;

    private static Task<AttemptAnswer> MayTryAsync(ClinicHubFactory copy, string phone, AttemptKind kind) =>
        copy.InScopeAsync(null, services => services.Get<IAttempts>().MayTryAsync(
            new AttemptQuestion(phone, kind, IsKnownPhone: true, Connection: "203.0.113.7", DeviceEnteredBefore: false)));

    [Theory]
    [Trait("Tier", "Smoke")]
    [Trait("Case", "REQ-005")]
    [InlineData(true)]
    [InlineData(false)]
    public async Task The_login_gives_shows_and_counts_its_code_as_before_in_either_copy(bool isTrial)
    {
        var phone = (await Data.Clinic()).Owner.Phone;
        await using var copy = app.CreateCopy(isTrial);
        var browser = new ApiClient(copy);

        var asked = await browser.RequestOtpAsync(phone);
        await asked.ShouldBeOkAsync();
        var body = (await asked.ReadNodeAsync()).AsObject();
        body.Select(p => p.Key).ShouldBe(["expiresInSeconds", "resendAfterSeconds", "devCode"], ignoreOrder: true);
        body["expiresInSeconds"].GetValue<int>().ShouldBe(300);
        body["resendAfterSeconds"].GetValue<int>().ShouldBe(60);
        var code = body["devCode"].GetValue<string>();
        code.ShouldMatch("^[0-9]{6}$");

        await (await browser.RequestOtpAsync(phone)).ShouldBeProblemAsync(HttpStatusCode.TooManyRequests, "tooManyRequests");
        await (await browser.VerifyOtpAsync(phone, AuthKit.WrongCode(code))).ShouldBeProblemAsync(HttpStatusCode.BadRequest, "invalidCode");
        (await App.LatestCodeAsync(phone)).Attempts.ShouldBe(1);
        var entered = await browser.VerifyOtpAsync(phone, code);
        await entered.ShouldBeOkAsync();
        entered.ShouldSetRefreshCookie();
        // The login asks nothing of the new sending
        (await App.QueryDbAsync(db => db.SendRequests.IgnoreQueryFilters().CountAsync(r => r.IsCode))).ShouldBe(0);
    }

    [Theory]
    [Trait("Case", "REQ-044")]
    [InlineData(true)]
    [InlineData(false)]
    public async Task A_new_code_may_be_asked_for_60_seconds_after_the_last_as_the_login_says(bool isTrial)
    {
        await using var copy = app.CreateCopy(isTrial);
        var phone = Unique.Phone();
        (await MayTryAsync(copy, phone, AttemptKind.AskForCode)).ShouldBe(new AttemptAnswer(true));
        await CodeAsync(copy, phone);
        var again = copy.Now().AddSeconds(60);

        copy.Clock.Advance(TimeSpan.FromSeconds(59));
        (await MayTryAsync(copy, phone, AttemptKind.AskForCode)).ShouldBe(new AttemptAnswer(false, again));
        var refused = await new ApiClient(copy).RequestOtpAsync(phone);
        await refused.ShouldBeProblemAsync(HttpStatusCode.TooManyRequests, "tooManyRequests");
        refused.Headers.RetryAfter.ShouldNotBeNull().Delta.ShouldBe(again - copy.Now());

        copy.Clock.Advance(TimeSpan.FromSeconds(1));
        (await MayTryAsync(copy, phone, AttemptKind.AskForCode)).ShouldBe(new AttemptAnswer(true));
        await (await new ApiClient(copy).RequestOtpAsync(phone)).ShouldBeOkAsync();
    }

    [Theory]
    [Trait("Case", "REQ-044")]
    [InlineData(true)]
    [InlineData(false)]
    public async Task After_five_codes_a_new_one_may_be_asked_for_when_the_oldest_is_an_hour_old(bool isTrial)
    {
        await using var copy = app.CreateCopy(isTrial);
        var phone = Unique.Phone();
        var again = copy.Now().AddHours(1);
        for (var i = 0; i < 5; i++)
        {
            (await MayTryAsync(copy, phone, AttemptKind.AskForCode)).IsAllowed.ShouldBeTrue($"before code {i + 1}");
            await CodeAsync(copy, phone);
            copy.Clock.Advance(TimeSpan.FromSeconds(60));
        }

        (await MayTryAsync(copy, phone, AttemptKind.AskForCode)).ShouldBe(new AttemptAnswer(false, again));
        copy.Clock.Advance(again - copy.Now() - TimeSpan.FromSeconds(1));
        (await MayTryAsync(copy, phone, AttemptKind.AskForCode)).ShouldBe(new AttemptAnswer(false, again));
        copy.Clock.Advance(TimeSpan.FromSeconds(1));
        (await MayTryAsync(copy, phone, AttemptKind.AskForCode)).ShouldBe(new AttemptAnswer(true));
    }

    [Theory]
    [Trait("Case", "REQ-044")]
    [InlineData(true)]
    [InlineData(false)]
    public async Task A_code_may_be_tried_again_until_its_fifth_wrong_try(bool isTrial)
    {
        await using var copy = app.CreateCopy(isTrial);
        var phone = Unique.Phone();
        var code = await CodeAsync(copy, phone);
        for (var i = 0; i < 5; i++)
        {
            (await MayTryAsync(copy, phone, AttemptKind.WrongCode)).ShouldBe(new AttemptAnswer(true), $"after {i} wrong tries");
            await new ApiClient(copy).VerifyOtpAsync(phone, AuthKit.WrongCode(code));
        }

        // When a new code may be asked for
        (await MayTryAsync(copy, phone, AttemptKind.WrongCode)).ShouldBe(new AttemptAnswer(false, copy.Now().AddSeconds(60)));
    }

    [Fact]
    [Trait("Case", "REQ-047")]
    public async Task Without_a_code_or_with_an_expired_one_a_try_is_not_blocked()
    {
        await using var copy = app.CreateCopy();
        var phone = Unique.Phone();
        (await MayTryAsync(copy, phone, AttemptKind.WrongCode)).ShouldBe(new AttemptAnswer(true), "no code was ever asked for");

        var code = await CodeAsync(copy, phone);
        await new ApiClient(copy).VerifyOtpAsync(phone, AuthKit.WrongCode(code));
        copy.Clock.Advance(TimeSpan.FromHours(1));
        await (await new ApiClient(copy).VerifyOtpAsync(phone, code)).ShouldBeProblemAsync(HttpStatusCode.BadRequest, "codeExpired");
        (await MayTryAsync(copy, phone, AttemptKind.WrongCode)).ShouldBe(new AttemptAnswer(true), "it has expired");
    }

    [Fact]
    [Trait("Case", "REQ-044")]
    public async Task After_five_codes_and_five_wrong_tries_the_time_is_when_the_oldest_code_is_an_hour_old()
    {
        await using var copy = app.CreateCopy();
        var phone = Unique.Phone();
        var again = copy.Now().AddHours(1);
        string code = null;
        for (var i = 0; i < 5; i++)
        {
            code = await CodeAsync(copy, phone);
            copy.Clock.Advance(TimeSpan.FromSeconds(60));
        }
        for (var i = 0; i < 5; i++)
            await new ApiClient(copy).VerifyOtpAsync(phone, AuthKit.WrongCode(code));

        (await MayTryAsync(copy, phone, AttemptKind.WrongCode)).ShouldBe(new AttemptAnswer(false, again));
    }

    [Fact]
    [Trait("Case", "REQ-044")]
    public async Task Asking_uses_nothing_up()
    {
        var phone = (await Data.Clinic()).Owner.Phone;
        for (var i = 0; i < 10; i++)
            (await MayTryAsync(App.Factory, phone, AttemptKind.AskForCode)).IsAllowed.ShouldBeTrue();
        var code = await CodeAsync(App.Factory, phone);
        for (var i = 0; i < 10; i++)
            (await MayTryAsync(App.Factory, phone, AttemptKind.WrongCode)).IsAllowed.ShouldBeTrue();

        (await App.LatestCodeAsync(phone)).Attempts.ShouldBe(0);
        await (await Anonymous().VerifyOtpAsync(phone, code)).ShouldBeOkAsync();
    }

    [Fact]
    [Trait("Case", "REQ-091")]
    public async Task A_number_in_another_form_is_the_same_number_and_what_is_no_number_may_never_try()
    {
        var phone = Unique.Phone();
        await CodeAsync(App.Factory, phone);
        var again = App.Factory.Now().AddSeconds(60);

        // +20 10… written as people write it
        foreach (var written in new[] { phone, phone.Replace("+20", "0"), phone.Replace("+20", "0020") })
            (await MayTryAsync(App.Factory, written, AttemptKind.AskForCode)).ShouldBe(new AttemptAnswer(false, again), written);
        foreach (var kind in new[] { AttemptKind.AskForCode, AttemptKind.WrongCode })
            (await MayTryAsync(App.Factory, "example", kind)).ShouldBe(new AttemptAnswer(false));
    }
}
