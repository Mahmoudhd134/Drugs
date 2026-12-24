using ClinicHub.Application.Common.Abstractions;
using ClinicHub.Application.Features.Operations.Contract;
using ClinicHub.IntegrationTests.Harness.Builders;
using ClinicHub.IntegrationTests.Harness.Databases;
using ClinicHub.IntegrationTests.Harness.Hosting;
using ClinicHub.IntegrationTests.Operations.TestHost;
using Microsoft.EntityFrameworkCore;
using Shouldly;

namespace ClinicHub.IntegrationTests.Operations;

/// <summary>What works by itself says how it went: kept, nobody alerted, and an exception's text goes nowhere.</summary>
[Collection(OperationsCollection.Name)]
[Trait("Area", "operations")]
public class OutcomeTests(OperationsAppFixture app) : IntegrationTest(app)
{
    [Theory]
    [Trait("Case", "REQ-022")]
    [InlineData(true)]
    [InlineData(false)]
    public async Task A_failure_and_a_success_are_kept_with_what_clinic_when_and_level_and_nobody_is_alerted(bool inAClinic)
    {
        int? clinicId = inAClinic ? (await Data.Clinic()).Id : null;
        var carrier = new ExampleCarrier();
        await using var copy = app.CreateCopy(isTrial: false, carrier);
        var what = $"example{Unique.Next()}";
        async Task ReportAsync(Outcome outcome)
        {
            await copy.InScopeAsync(clinicId, services => services.Get<IOutcomes>().ReportAsync(outcome));
            copy.Clock.Advance(TimeSpan.FromMinutes(1));
        }
        var start = copy.Now();

        await ReportAsync(new Outcome.Failure(what, FailureLevel.Urgent, FailureKind.NoAnswer));
        await ReportAsync(new Outcome.Failure(what, FailureLevel.InTheMorningMessage, FailureKind.Refused));
        await ReportAsync(new Outcome.Success(what));

        var rows = await App.QueryDbAsync(db =>
            db.OutcomeReports.IgnoreQueryFilters().AsNoTracking().Where(r => r.What == what).OrderBy(r => r.At).ToListAsync());
        rows.Select(r => (r.ClinicId, r.At, r.Level, r.Failure)).ShouldBe(
        [
            (clinicId, start, "urgent", "noAnswer"),
            (clinicId, start.AddMinutes(1), "inTheMorningMessage", "refused"),
            (clinicId, start.AddMinutes(2), null, null),
        ]);
        carrier.Carried.ShouldBeEmpty();
        (await App.QueryDbAsync(db => db.SendRequests.IgnoreQueryFilters().CountAsync(r => r.CreatedAt >= start))).ShouldBe(0);
    }

    [Theory]
    [Trait("Case", "REQ-024")]
    [InlineData(true)]
    [InlineData(false)]
    public async Task A_failure_told_in_a_transaction_that_rolls_back_is_kept(bool inAClinic)
    {
        int? clinicId = inAClinic ? (await Data.Clinic()).Id : null;
        var what = $"example{Unique.Next()}";

        await App.Factory.InScopeAsync(clinicId, services => services.Get<ITransactionRunner>().RunAsync(async _ =>
        {
            await services.Get<IOutcomes>().ReportAsync(new Outcome.Failure(what, FailureLevel.Urgent, FailureKind.Fault));
            return false;
        }, commit: saved => saved));

        var row = await App.QueryDbAsync(db => db.OutcomeReports.IgnoreQueryFilters().SingleAsync(r => r.What == what));
        row.ClinicId.ShouldBe(clinicId);
        row.Failure.ShouldBe("fault");
    }

    [Fact]
    [Trait("Case", "REQ-023")]
    public async Task A_phone_in_an_exceptions_text_is_neither_in_the_kept_failure_nor_in_a_log_line()
    {
        var clinic = await Data.Clinic();
        var logs = new CapturedLogs();
        await using var copy = app.CreateCopy(logs: logs);
        var phone = Unique.Phone();
        var request = new TimedRequest(OperationsKit.NewKey(), ExampleWorks.Name, copy.Now(), copy.Now().AddHours(1), $"example-{Unique.Next()}");
        app.Works.When(request.Subject, _ => throw new ExampleException($"The number {phone} was refused"));
        await copy.InScopeAsync(clinic.Id, services => services.Get<ITimedRequests>().AskAsync(request));

        await copy.RunBackgroundRoundAsync();

        (await copy.InScopeAsync(clinic.Id, services => services.Get<ITimedRequests>().GetAsync(request.Key)))
            .ShouldBe(new TimedAnswer(TimedState.Failed, FailureKind.Fault));
        (await new EveryTable(copy.ConnectionString).HoldingAsync(phone)).ShouldBeEmpty();
        logs.All.ShouldContain(e => e.Message.Contains(nameof(ExampleException)));
        logs.All.Where(e => e.Message.Contains(phone) || e.Exception?.Contains(phone) == true).ShouldBeEmpty();
    }

    private sealed class ExampleException(string message) : Exception(message);
}
