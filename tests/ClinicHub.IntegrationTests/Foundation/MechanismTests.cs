using System.Net;
using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Foundation.Contract;
using ClinicHub.Application.Features.Access.Contract;
using ClinicHub.IntegrationTests.Foundation.TestHost;
using ClinicHub.IntegrationTests.Harness.Assertions;
using Microsoft.Extensions.DependencyInjection;
using Shouldly;

namespace ClinicHub.IntegrationTests.Foundation;

/// <summary>
/// Every mechanism asked by a module (foundation tech § Mechanisms and their temporary answers): it answers in a trial clinic, and
/// is <c>notReleased</c> everywhere else. What each answers: here for those that keep rows, else TemporaryAnswersTests (unit).
/// </summary>
[Collection(FoundationCollection.Name)]
[Trait("Area", "access")]
public class MechanismTests(FoundationAppFixture app) : FoundationTest(app)
{
    private static readonly Subject Thing = new("examples", "form:1");

    private static Func<IServiceProvider, Task<Result>> Ask<TMechanism>(params Func<TMechanism, Task<Result>>[] asks) => async services =>
    {
        Result last = null;
        foreach (var ask in asks) last = await ask(services.GetRequiredService<TMechanism>());
        return last;
    };

    private static readonly NewStaffMember Mona = new("Mona", "01001234567", [0], SeesPatients: false);

    /// <summary>
    /// One line per question, named after its method, the earlier calls it needs before it. <c>IReleases</c> and <c>ITestMode</c> answer no Result: ANS-022.
    /// <see cref="NotAsked"/>: those that are no question of a module to a mechanism.
    /// </summary>
    private static readonly Dictionary<string, Func<IServiceProvider, Task<Result>>> Asks = new()
    {
        ["IClinicProfile.GetAsync"] = Ask<IClinicProfile>(async x => await x.GetAsync()),
        ["IClinicDay.TodayAsync"] = Ask<IClinicDay>(async x => await x.TodayAsync()),
        ["IClinicDay.DayOfAsync"] = Ask<IClinicDay>(async x => await x.DayOfAsync(new DateTime(2027, 1, 2, 19, 0, 0, DateTimeKind.Utc))),
        ["IClinicDay.StartOfAsync"] = Ask<IClinicDay>(async x => await x.StartOfAsync(new DateOnly(2027, 1, 2))),
        ["IClinicDay.BoundsOfAsync"] = Ask<IClinicDay>(async x => await x.BoundsOfAsync(new DateOnly(2027, 1, 2))),
        ["ISeesPatients.ListAsync"] = Ask<ISeesPatients>(async x => await x.ListAsync()),
        ["ISeesPatients.ListWithStoppedAsync"] = Ask<ISeesPatients>(async x => await x.ListWithStoppedAsync()),
        ["ISoldFeatures.SuggestAsync"] = Ask<ISoldFeatures>(async x => await x.SuggestAsync(Application.Common.Access.Feature.StaffAndPermissions)),
        ["ISoldFeatures.ClosingAsync"] = Ask<ISoldFeatures>(async x => await x.ClosingAsync(Application.Common.Access.Feature.StaffAndPermissions)),
        ["IWaysOfWorking.GetAsync"] = Ask<IWaysOfWorking>(async x => await x.GetAsync(ExampleQueueOrder.Key)),
        ["IStopping.AskAsync"] = Ask<IStopping>(async x => await x.AskAsync(ExampleChangePriceHandler.Of("service:8"))),
        ["IChangeLog.AddAsync"] = Ask<IChangeLog>(x => x.AddAsync(new SettingChange(Application.Common.Access.Part.Services, ExampleChangePriceHandler.Of("service:8"), new Sentence("example.priceChanged"), [new ChangedValue(null, "300", "350")]))),
        ["IAccessLog.AddAsync"] = Ask<IAccessLog>(x => x.AddAsync(new PatientAccess(1, PatientPart.Of(ExamplePart.File), PatientAccessKind.Opened))),
        ["IWaitingForYou.AddAsync"] = Ask<IWaitingForYou>(x => x.AddAsync(ExampleChangePriceHandler.Waiting("service:8"))),
        ["IWaitingForYou.SettleAsync"] = Ask<IWaitingForYou>(x => x.AddAsync(ExampleChangePriceHandler.Waiting("service:8")), x => x.SettleAsync(ExampleChangePriceHandler.Of("service:8"))),
        ["IApprovals.AskAsync"] = Ask<IApprovals>(async x => await x.AskAsync(ExampleChangePriceHandler.Approval("service:8"))),
        ["IApprovals.GetAsync"] = Ask<IApprovals>(async x => await x.GetAsync(1)),
        ["IApprovals.GetLastAsync"] = Ask<IApprovals>(async x => await x.AskAsync(ExampleChangePriceHandler.Approval("service:8")), async x => await x.GetLastAsync(ExampleChangePriceHandler.Of("service:8"))),
        ["IApprovals.WithdrawAsync"] = Ask<IApprovals>(async x => await x.WithdrawAsync(1)),
        ["IVersions.SaveDraftAsync"] = Ask<IVersions>(async x => await x.SaveDraftAsync(Thing, "{}", new SeenVersion(null, null))),
        ["IVersions.GetDraftAsync"] = Ask<IVersions>(async x => await x.GetDraftAsync(Thing)),
        ["IVersions.PublishAsync"] = Ask<IVersions>(async x => await x.SaveDraftAsync(Thing, "{}", new SeenVersion(null, null)),
            async x =>
            {
                var draft = await x.GetDraftAsync(Thing);
                return await x.PublishAsync(Thing, new SeenVersion(draft.IsSuccess ? draft.Data.ChangedAt : null, null));
            }),
        ["IVersions.GetPublishedAsync"] = Ask<IVersions>(async x => await x.GetPublishedAsync(Thing)),
    };

    /// <summary>What answers a Result and isn't asked so: each with its own cases.</summary>
    private static readonly string[] NotAsked =
    [
        "ISavedChanges.SaveAsync", // the rule every save goes through, inside a command that was let through already: CLIN-016 to 018
        "IPinConfirmation.CheckAsync", // refuses with its own answer everywhere but in a trial clinic: STF-021
        "IStaffJoining.AddAsync", // needs a job of the clinic: STF-010
        "ISending.SendAsync", "ISending.GetAsync", // the operations' requests: REQ
    ];

    public static TheoryData<string> Questions => new(Asks.Keys);

    [Fact]
    [Trait("Case", "ANS-001")]
    public void Every_question_a_module_can_ask_has_its_line_here()
    {
        // Read from the contracts, built and temporary answers alike: what isn't asked is said by name
        string[] contracts = [typeof(IClinicDay).Namespace, typeof(ISoldFeatures).Namespace];
        var questions = typeof(IClinicDay).Assembly.GetTypes().Where(t => t.IsInterface && contracts.Contains(t.Namespace))
            .SelectMany(t => t.GetMethods().Where(m => AnswersAResult(m.ReturnType)).Select(m => $"{t.Name}.{m.Name}")).Distinct();

        questions.ShouldBe(Asks.Keys.Concat(NotAsked), ignoreOrder: true);
    }

    private static bool AnswersAResult(Type type) =>
        type.IsGenericType && type.GetGenericTypeDefinition() == typeof(Task<>) && typeof(Result).IsAssignableFrom(type.GetGenericArguments()[0]);

    [Theory]
    [Trait("Case", "ANS-001")]
    [MemberData(nameof(Questions))]
    public async Task In_a_trial_clinic_a_mechanism_answers_and_never_with_an_error(string question)
    {
        var trial = await Data.Clinic().Trial();

        (await Host.AsAsync(Caller.Of(trial.Owner), Asks[question])).ShouldSucceed();
    }

    [Theory]
    [Trait("Case", "ANS-002")]
    [MemberData(nameof(Questions))]
    public async Task Outside_a_trial_clinic_it_is_not_released_and_nothing_is_saved(string question)
    {
        Caller[] callers = [Caller.Of((await Data.Clinic()).Owner), await Host.SuperAdminAsync(inTemplate: true), await Host.SuperAdminAsync(inTemplate: false)];
        var before = await Host.EntryCountAsync();

        foreach (var caller in callers)
            (await Host.AsAsync(caller, Asks[question])).ShouldBeRefused(HttpStatusCode.Forbidden, "notReleased");

        (await Host.EntryCountAsync()).ShouldBe(before);
    }

    [Fact]
    [Trait("Case", "ANS-009")]
    public async Task Whoever_sees_patients_is_every_active_staff_member_of_this_clinic()
    {
        var trial = await Data.Clinic().Trial().OwnedBy(Harness.Builders.Unique.Phone(), "Chadi");
        var amal = await Data.Staff(trial).Named("Amal");
        var badr = await Data.Staff(trial).Named("Badr").WithRoles((await Data.Role(trial).WithPermissions()).Id);
        await Data.Staff(trial).Named("Stopped").Inactive();
        await Data.RemoveStaffAsync(await Data.Staff(trial).Named("Removed"));
        await Data.Staff(await Data.Clinic().Trial()).Named("Of another clinic");

        var result = await Host.AsAsync<ISeesPatients, Result<IReadOnlyList<StaffName>>>(Caller.Of(amal), x => x.ListAsync());

        result.ShouldSucceed().Select(s => (s.StaffId, s.FullName)).ShouldBe([(amal.Id, "Amal"), (badr.Id, "Badr"), (trial.Owner.Id, "Chadi")]);
    }
}
