using System.Net;
using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Foundation.Contract;
using ClinicHub.Application.Features.Foundation.Temporary;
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
    private static readonly VersionedThing Thing = new("exampleForm", "1");

    private static Func<IServiceProvider, Task<Result>> Ask<TMechanism>(params Func<TMechanism, Task<Result>>[] asks) => async services =>
    {
        Result last = null;
        foreach (var ask in asks) last = await ask(services.GetRequiredService<TMechanism>());
        return last;
    };

    /// <summary>One line per question, the earlier calls it needs before it. <c>IReleases</c> and <c>ITestMode</c> answer no Result: ANS-022.</summary>
    private static readonly Dictionary<string, Func<IServiceProvider, Task<Result>>> Asks = new()
    {
        ["IClinicProfile"] = Ask<IClinicProfile>(async x => await x.GetAsync()),
        ["IClinicDay"] = Ask<IClinicDay>(async x => await x.TodayAsync()),
        ["ISeesPatients"] = Ask<ISeesPatients>(async x => await x.ListAsync()),
        ["IWaysOfWorking"] = Ask<IWaysOfWorking>(async x => await x.GetAsync(ExampleQueueOrder.Key)),
        ["IStopping"] = Ask<IStopping>(async x => await x.AskAsync("exampleService", "8")),
        ["IChangeLog"] = Ask<IChangeLog>(x => x.AddAsync(new SettingChange(Application.Common.Access.Part.Services, "service:8", new Sentence("example.priceChanged"), "300", "350"))),
        ["IAccessLog"] = Ask<IAccessLog>(x => x.AddAsync(new PatientAccess(1, "example", PatientAccessKind.Opened))),
        ["IWaitingForYou.Add"] = Ask<IWaitingForYou>(x => x.AddAsync(ExampleChangePriceHandler.Waiting("service:8"))),
        ["IWaitingForYou.Settle"] = Ask<IWaitingForYou>(x => x.AddAsync(ExampleChangePriceHandler.Waiting("service:8")), x => x.SettleAsync("service:8")),
        ["IApprovals.Ask"] = Ask<IApprovals>(async x => await x.AskAsync(ExampleChangePriceHandler.Approval("service:8"))),
        ["IApprovals.Get"] = Ask<IApprovals>(async x => await x.AskAsync(ExampleChangePriceHandler.Approval("service:8")), async x => await x.GetAsync("service:8")),
        ["IVersions.SaveDraft"] = Ask<IVersions>(async x => await x.SaveDraftAsync(Thing, "{}", new SeenVersion(null, null))),
        ["IVersions.GetDraft"] = Ask<IVersions>(async x => await x.GetDraftAsync(Thing)),
        ["IVersions.Publish"] = Ask<IVersions>(async x => await x.SaveDraftAsync(Thing, "{}", new SeenVersion(null, null)), async x => await x.PublishAsync(Thing)),
        ["IVersions.GetPublished"] = Ask<IVersions>(async x => await x.GetPublishedAsync(Thing)),
    };

    public static TheoryData<string> Questions => new(Asks.Keys);

    [Fact]
    [Trait("Case", "ANS-001")]
    public void Every_temporary_answer_has_its_line_here()
    {
        var temporary = typeof(TemporaryClinicDay).Assembly.GetTypes().Where(t => t.Namespace == typeof(TemporaryClinicDay).Namespace && t is { IsClass: true, IsNested: false })
            .SelectMany(t => t.GetInterfaces()).Where(i => i.Namespace == typeof(IClinicDay).Namespace).Select(i => i.Name);

        temporary.ShouldBe(Asks.Keys.Select(k => k.Split('.')[0]).Distinct().Append(nameof(IReleases)).Append(nameof(ITestMode)), ignoreOrder: true);
    }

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

        var result = await Host.AsAsync<ISeesPatients, Result<IReadOnlyList<Application.Features.Access.Contract.StaffName>>>(Caller.Of(amal), x => x.ListAsync());

        result.ShouldSucceed().Select(s => (s.StaffId, s.FullName)).ShouldBe([(amal.Id, "Amal"), (badr.Id, "Badr"), (trial.Owner.Id, "Chadi")]);
    }
}
