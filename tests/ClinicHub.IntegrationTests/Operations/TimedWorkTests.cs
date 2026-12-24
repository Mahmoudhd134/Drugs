using ClinicHub.Application.Common.Abstractions;
using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Operations.Contract;
using ClinicHub.Domain.Catalog;
using ClinicHub.IntegrationTests.Access;
using ClinicHub.IntegrationTests.Harness.Builders;
using ClinicHub.IntegrationTests.Harness.Hosting;
using ClinicHub.IntegrationTests.Operations.TestHost;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Shouldly;

namespace ClinicHub.IntegrationTests.Operations;

/// <summary><see cref="ITimedRequests"/> and the round that does what is due. The hosted services are off here: a test calls the round itself.</summary>
[Collection(OperationsCollection2.Name)]
[Trait("Area", "operations")]
public class TimedWorkTests(OperationsAppFixture app) : IntegrationTest(app)
{
    private static readonly TimeSpan OneSecond = TimeSpan.FromSeconds(1);

    private ClinicHubFactory Trial => App.Factory;

    /// <summary>A request of the example module, due in an hour and useful for one more.</summary>
    private static TimedRequest NewRequest(ClinicHubFactory copy) =>
        new(OperationsKit.NewKey(), ExampleWorks.Name, copy.Now().AddHours(1), copy.Now().AddHours(2), $"example-{Unique.Next()}");

    private static Task<TimedAnswer> AskAsync(ClinicHubFactory copy, ClinicHandle clinic, TimedRequest request) =>
        copy.InScopeAsync(clinic.Id, services => services.Get<ITimedRequests>().AskAsync(request));

    private static Task<TimedAnswer> StateAsync(ClinicHubFactory copy, ClinicHandle clinic, TimedRequest request) =>
        copy.InScopeAsync(clinic.Id, services => services.Get<ITimedRequests>().GetAsync(request.Key));

    private async Task<(ClinicHandle Clinic, TimedRequest Request)> AskedAsync()
    {
        var clinic = await Data.Clinic();
        var request = NewRequest(Trial);
        (await AskAsync(Trial, clinic, request)).ShouldBe(new TimedAnswer(TimedState.WaitingForItsTime));
        return (clinic, request);
    }

    private static void MoveTo(ClinicHubFactory copy, DateTime moment) => copy.Clock.Advance(moment - copy.Now());

    [Fact]
    [Trait("Tier", "Smoke")]
    [Trait("Case", "REQ-030")]
    public async Task A_task_is_done_once_at_its_time_and_not_a_minute_before()
    {
        var (clinic, request) = await AskedAsync();

        MoveTo(Trial, request.DueAt.AddMinutes(-1));
        await Trial.RunBackgroundRoundAsync();
        app.Works.RunsOf(request.Subject).ShouldBe(0);
        (await StateAsync(Trial, clinic, request)).ShouldBe(new TimedAnswer(TimedState.WaitingForItsTime));

        MoveTo(Trial, request.DueAt);
        await Trial.RunBackgroundRoundAsync();
        app.Works.RunsOf(request.Subject).ShouldBe(1);
        (await StateAsync(Trial, clinic, request)).ShouldBe(new TimedAnswer(TimedState.Done));

        Trial.Clock.Advance(TimeSpan.FromMinutes(1));
        await Trial.RunBackgroundRoundAsync();
        app.Works.RunsOf(request.Subject).ShouldBe(1);
    }

    [Fact]
    [Trait("Case", "REQ-030")]
    public void The_work_looks_for_due_tasks_every_minute()
    {
        var works = Trial.Services.GetServices<BackgroundWorkEntry>().Select(w => w.Every).ToList();

        works.ShouldNotBeEmpty();
        works.ShouldAllBe(every => every == TimeSpan.FromMinutes(1));
    }

    [Fact]
    [Trait("Case", "REQ-031")]
    public async Task Two_rounds_that_find_a_due_task_at_the_same_moment_do_it_once()
    {
        var (clinic, request) = await AskedAsync();
        MoveTo(Trial, request.DueAt);
        using var meeting = app.MeetingPoint.Expect("TimedTasks", callers: 2);

        await Task.WhenAll(Trial.RunBackgroundRoundAsync(), Trial.RunBackgroundRoundAsync());

        meeting.Held.IsCompletedSuccessfully.ShouldBeTrue("the two rounds never met at the table");
        app.Works.RunsOf(request.Subject).ShouldBe(1);
        (await StateAsync(Trial, clinic, request)).ShouldBe(new TimedAnswer(TimedState.Done));
    }

    [Fact]
    [Trait("Case", "REQ-031")]
    public async Task A_round_that_starts_while_a_task_is_being_done_leaves_it_alone()
    {
        var (clinic, request) = await AskedAsync();
        var started = new TaskCompletionSource();
        var finish = new TaskCompletionSource();
        app.Works.When(request.Subject, async _ =>
        {
            started.TrySetResult();
            await finish.Task;
        });
        MoveTo(Trial, request.DueAt);

        var first = Trial.RunBackgroundRoundAsync();
        await first.UntilAsync(started.Task, "the task to start");
        Trial.Clock.Advance(TimeSpan.FromMinutes(1));
        await Trial.RunBackgroundRoundAsync().WaitAsync(OperationsKit.Patience, "the second round");
        (await StateAsync(Trial, clinic, request)).ShouldBe(new TimedAnswer(TimedState.Working));
        finish.SetResult();
        await first.WaitAsync(OperationsKit.Patience, "the first round");

        app.Works.RunsOf(request.Subject).ShouldBe(1);
        (await StateAsync(Trial, clinic, request)).ShouldBe(new TimedAnswer(TimedState.Done));
    }

    [Fact]
    [Trait("Case", "REQ-032")]
    public async Task A_task_that_says_it_is_not_needed_any_more_is_not_run()
    {
        var (clinic, request) = await AskedAsync();
        app.Works.NoLongerNeeds(request.Subject);
        MoveTo(Trial, request.DueAt);

        await Trial.RunBackgroundRoundAsync();

        app.Works.RunsOf(request.Subject).ShouldBe(0);
        (await StateAsync(Trial, clinic, request)).ShouldBe(new TimedAnswer(TimedState.NoLongerNeeded));
    }

    [Fact]
    [Trait("Case", "REQ-033")]
    public async Task A_task_of_a_module_that_was_taken_out_is_no_longer_needed_once_and_never_a_failure()
    {
        var (clinic, request) = await AskedAsync();
        await using var without = app.CreateCopy(withTheModule: false);
        MoveTo(without, request.DueAt);

        await without.RunBackgroundRoundAsync();
        (await StateAsync(without, clinic, request)).ShouldBe(new TimedAnswer(TimedState.NoLongerNeeded));
        var settledAt = without.Now();

        without.Clock.Advance(TimeSpan.FromMinutes(1));
        await without.RunBackgroundRoundAsync();
        (await StateAsync(without, clinic, request)).ShouldBe(new TimedAnswer(TimedState.NoLongerNeeded));
        (await App.QueryDbAsync(db => db.TimedTasks.IgnoreQueryFilters().SingleAsync(t => t.Key == request.Key.Key))).UpdatedAt.ShouldBe(settledAt);
    }

    [Fact]
    [Trait("Case", "REQ-034")]
    public async Task A_task_that_throws_has_failed_with_its_reason_is_not_run_again_and_the_others_still_run()
    {
        var clinic = await Data.Clinic();
        var requests = Enumerable.Range(0, 3).Select(i => NewRequest(Trial) with { DueAt = Trial.Now().AddMinutes(10 + i) }).ToList();
        foreach (var request in requests)
            await AskAsync(Trial, clinic, request);
        var (before, broken, after) = (requests[0], requests[1], requests[2]);
        app.Works.When(broken.Subject, _ => throw new InvalidOperationException("example fault"));
        MoveTo(Trial, after.DueAt);

        await Trial.RunBackgroundRoundAsync();
        Trial.Clock.Advance(TimeSpan.FromMinutes(1));
        await Trial.RunBackgroundRoundAsync();

        foreach (var request in requests)
            app.Works.RunsOf(request.Subject).ShouldBe(1);
        (await StateAsync(Trial, clinic, broken)).ShouldBe(new TimedAnswer(TimedState.Failed, FailureKind.Fault));
        (await StateAsync(Trial, clinic, before)).ShouldBe(new TimedAnswer(TimedState.Done));
        (await StateAsync(Trial, clinic, after)).ShouldBe(new TimedAnswer(TimedState.Done));
    }

    [Theory]
    [Trait("Case", "REQ-035")]
    [InlineData(1, TimedState.Done)]
    [InlineData(0, TimedState.Missed)]
    [InlineData(-1, TimedState.Missed)]
    public async Task After_a_stop_a_past_task_is_done_while_it_is_useful_and_missed_from_that_moment_on(int secondsLeft, TimedState expected)
    {
        var (clinic, request) = await AskedAsync();
        // The application stopped before the task's time and starts again after it
        await using var again = app.CreateCopy();
        MoveTo(again, request.UsefulUntil - secondsLeft * OneSecond);

        await again.RunBackgroundRoundAsync();
        await again.RunBackgroundRoundAsync();

        app.Works.RunsOf(request.Subject).ShouldBe(expected == TimedState.Done ? 1 : 0);
        (await StateAsync(again, clinic, request)).ShouldBe(new TimedAnswer(expected));
    }

    [Fact]
    [Trait("Case", "REQ-039")]
    public async Task A_task_the_application_stopped_in_the_middle_of_has_failed_after_the_start_and_is_not_run_again()
    {
        var (clinic, request) = await AskedAsync();
        // What a stop in the middle leaves behind
        (await App.OutsideTheApp.ExecuteAsync("""UPDATE "TimedTasks" SET "State" = 'working' WHERE "Key" = @p0""", request.Key.Key)).ShouldBe(1);

        await using var again = app.CreateCopy();
        MoveTo(again, request.DueAt);
        await again.RunBackgroundRoundAsync();

        app.Works.RunsOf(request.Subject).ShouldBe(0);
        (await StateAsync(again, clinic, request)).ShouldBe(new TimedAnswer(TimedState.Failed, FailureKind.Interrupted));
    }

    [Fact]
    [Trait("Tier", "Smoke")]
    [Trait("Case", "REQ-036")]
    public async Task In_a_real_copy_a_timed_request_fails_and_never_runs()
    {
        var clinic = await Data.Clinic();
        await using var real = app.CreateCopy(isTrial: false);
        var request = NewRequest(real);

        var failed = new TimedAnswer(TimedState.Failed, FailureKind.NotAvailable);
        (await AskAsync(real, clinic, request)).ShouldBe(failed);
        (await StateAsync(real, clinic, request)).ShouldBe(failed);

        foreach (var moment in new[] { request.DueAt, request.UsefulUntil })
        {
            MoveTo(real, moment);
            await real.RunBackgroundRoundAsync();
        }
        app.Works.RunsOf(request.Subject).ShouldBe(0);
        (await StateAsync(real, clinic, request)).ShouldBe(failed);
    }

    [Fact]
    [Trait("Case", "REQ-045")]
    public async Task A_task_still_waiting_when_a_trial_copy_becomes_a_real_one_fails_at_its_time_and_is_not_run()
    {
        var (clinic, request) = await AskedAsync();
        await using var real = app.CreateCopy(isTrial: false);

        MoveTo(real, request.DueAt - OneSecond);
        await real.RunBackgroundRoundAsync();
        (await StateAsync(real, clinic, request)).ShouldBe(new TimedAnswer(TimedState.WaitingForItsTime));

        MoveTo(real, request.DueAt);
        await real.RunBackgroundRoundAsync();
        (await StateAsync(real, clinic, request)).ShouldBe(new TimedAnswer(TimedState.Failed, FailureKind.NotAvailable));
        app.Works.RunsOf(request.Subject).ShouldBe(0);
    }

    [Fact]
    [Trait("Case", "REQ-037")]
    [Trait("Case", "REQ-038")]
    public async Task Each_task_of_a_round_sees_and_saves_in_its_own_clinic_only()
    {
        var a = await Data.Clinic();
        var b = await Data.Clinic();
        var ofA = await Data.Protocol(a);
        var ofB = await Data.Protocol(b);
        var first = NewRequest(Trial);
        var second = NewRequest(Trial) with { DueAt = first.DueAt.AddSeconds(1) };
        var seen = new Dictionary<string, (int? ClinicId, List<string> Names)>();
        foreach (var (clinic, request) in new[] { (a, first), (b, second) })
        {
            app.Works.When(request.Subject, async services =>
            {
                var db = services.Get<IAppDbContext>();
                seen[request.Subject] = (services.Get<IClinicContext>().ClinicId, await db.Protocols.Select(p => p.Name).ToListAsync());
                db.Protocols.Add(new Protocol { Name = $"Saved by {request.Subject}" });
                await db.SaveChangesAsync();
                // Left unsaved: nothing of it may reach the next task
                db.Protocols.Add(new Protocol { Name = $"Left by {request.Subject}" });
            });
            await AskAsync(Trial, clinic, request);
        }
        MoveTo(Trial, second.DueAt);

        await Trial.RunBackgroundRoundAsync();

        app.Works.RunsAmong(first.Subject, second.Subject).ShouldBe([first.Subject, second.Subject], ignoreOrder: true);
        seen[first.Subject].ClinicId.ShouldBe(a.Id);
        seen[first.Subject].Names.ShouldContain(ofA.Name);
        seen[first.Subject].Names.ShouldNotContain(ofB.Name);
        seen[second.Subject].ClinicId.ShouldBe(b.Id);
        seen[second.Subject].Names.ShouldContain(ofB.Name);
        seen[second.Subject].Names.ShouldNotContain(ofA.Name);
        var saved = await App.QueryDbAsync(db => db.Protocols.IgnoreQueryFilters().Where(p => p.Name.StartsWith("Saved by ")).Select(p => new { p.Name, p.ClinicId }).ToListAsync());
        saved.ShouldContain(p => p.Name == $"Saved by {first.Subject}" && p.ClinicId == a.Id);
        saved.ShouldContain(p => p.Name == $"Saved by {second.Subject}" && p.ClinicId == b.Id);
        (await App.QueryDbAsync(db => db.Protocols.IgnoreQueryFilters().CountAsync(p => p.ClinicId == b.Id && p.Name == $"Left by {first.Subject}"))).ShouldBe(0);
        (await StateAsync(Trial, a, first)).ShouldBe(new TimedAnswer(TimedState.Done));
        (await StateAsync(Trial, b, second)).ShouldBe(new TimedAnswer(TimedState.Done));
    }

    [Fact]
    [Trait("Case", "REQ-037")]
    public async Task Another_clinic_does_not_find_the_task_by_its_key()
    {
        var (_, request) = await AskedAsync();
        var other = await Data.Clinic();

        (await StateAsync(Trial, other, request)).ShouldBeNull();
    }

    [Theory]
    [Trait("Case", "REQ-037")]
    [InlineData(false)]
    [InlineData(true)]
    public async Task A_task_of_a_suspended_or_deleted_clinic_is_no_longer_needed(bool deleted)
    {
        var (clinic, request) = await AskedAsync();
        await (deleted ? Data.DeleteClinicAsync(clinic) : Data.SuspendClinicAsync(clinic));
        MoveTo(Trial, request.DueAt);

        await Trial.RunBackgroundRoundAsync();

        app.Works.RunsOf(request.Subject).ShouldBe(0);
        (await StateAsync(Trial, clinic, request)).ShouldBe(new TimedAnswer(TimedState.NoLongerNeeded));
    }

    [Fact]
    [Trait("Case", "REQ-075")]
    public async Task Asked_twice_with_one_key_the_first_stays_as_it_was_also_after_it_is_done()
    {
        var (clinic, request) = await AskedAsync();
        var again = Later(request);
        (await AskAsync(Trial, clinic, again)).ShouldBe(Waits);

        MoveTo(Trial, request.DueAt);
        await Trial.RunBackgroundRoundAsync();
        (await AskAsync(Trial, clinic, again)).ShouldBe(new TimedAnswer(TimedState.Done));
        MoveTo(Trial, again.DueAt);
        await Trial.RunBackgroundRoundAsync();

        app.Works.RunsAmong(request.Subject, again.Subject).ShouldBe([request.Subject]);
    }

    [Fact]
    [Trait("Case", "REQ-076")]
    public async Task Of_the_tasks_that_are_due_the_oldest_is_done_first()
    {
        var clinic = await Data.Clinic();
        var requests = new[] { 30, 10, 20 }.Select(minutes => NewRequest(Trial) with { DueAt = Trial.Now().AddMinutes(minutes) }).ToList();
        foreach (var request in requests) await AskAsync(Trial, clinic, request);
        MoveTo(Trial, requests[0].DueAt);

        await Trial.RunBackgroundRoundAsync();

        app.Works.RunsAmong([.. requests.Select(r => r.Subject)]).ShouldBe([requests[1].Subject, requests[2].Subject, requests[0].Subject]);
    }

    [Fact]
    [Trait("Case", "REQ-077")]
    public async Task A_task_that_throws_when_it_is_asked_whether_it_is_needed_has_failed_and_the_others_run()
    {
        var (clinic, request) = await AskedAsync();
        app.Works.CannotSayIfNeeded(request.Subject);
        var after = NewRequest(Trial) with { DueAt = request.DueAt.AddSeconds(1) };
        await AskAsync(Trial, clinic, after);
        MoveTo(Trial, after.DueAt);

        await Trial.RunBackgroundRoundAsync();

        app.Works.RunsAmong(request.Subject, after.Subject).ShouldBe([after.Subject]);
        (await StateAsync(Trial, clinic, request)).ShouldBe(new TimedAnswer(TimedState.Failed, FailureKind.Fault));
    }

    // ---- What it came to, and as whom ----

    [Fact]
    [Trait("Case", "REQ-048")]
    public async Task A_task_whose_work_gives_back_a_refusal_has_failed_as_refused_and_is_not_run_again()
    {
        var (clinic, request) = await AskedAsync();
        app.Works.WhenItGives(request.Subject, _ => Task.FromResult<Result>(CommonErrors.Conflict));
        MoveTo(Trial, request.DueAt);

        await Trial.RunBackgroundRoundAsync();
        await Trial.RunBackgroundRoundAsync();

        app.Works.RunsOf(request.Subject).ShouldBe(1);
        (await StateAsync(Trial, clinic, request)).ShouldBe(new TimedAnswer(TimedState.Failed, FailureKind.Refused));
    }

    [Fact]
    [Trait("Case", "ACT-062")]
    [Trait("Case", "ACT-065")]
    public async Task A_task_sends_commands_as_the_system_in_its_clinic_and_nothing_after_it_is_the_system()
    {
        var (trial, ordinary) = (await Data.Clinic().Trial(), await Data.Clinic());
        var answers = new Dictionary<string, Result>();
        var requests = new List<TimedRequest>();
        foreach (var clinic in new[] { trial, ordinary })
        {
            var request = NewRequest(Trial);
            app.Works.WhenItGives(request.Subject, async services => answers[request.Subject] = await services.Get<ISender>().Send(new ExampleCommandOfTheSystem(async inner =>
            {
                inner.Get<IAppDbContext>().Protocols.Add(new Protocol { Name = $"By the system, {request.Subject}" });
                await inner.Get<IAppDbContext>().SaveChangesAsync();
                return Result.Success();
            })));
            await AskAsync(Trial, clinic, request);
            requests.Add(request);
        }
        MoveTo(Trial, requests[0].DueAt);

        await Trial.RunBackgroundRoundAsync();

        answers[requests[0].Subject].IsSuccess.ShouldBeTrue(answers[requests[0].Subject].Error?.Code);
        (await StateAsync(Trial, trial, requests[0])).ShouldBe(new TimedAnswer(TimedState.Done));
        (await App.QueryDbAsync(db => db.Protocols.IgnoreQueryFilters().Where(p => p.Name.StartsWith("By the system, ")).Select(p => p.ClinicId).ToListAsync()))
            .ShouldBe([trial.Id]);
        // Release is asked of the system too
        answers[requests[1].Subject].Error?.Code.ShouldBe("notReleased");
        (await StateAsync(Trial, ordinary, requests[1])).ShouldBe(new TimedAnswer(TimedState.Failed, FailureKind.Refused));

        (await Trial.InScopeAsync(trial.Id, services => services.Get<ISender>().Send(new ExampleCommandOfTheSystem(_ => throw new InvalidOperationException("not run"))))).IsSuccess.ShouldBeFalse();
    }

    // ---- Replaced and cancelled ----

    private static Task<TimedAnswer> ReplaceAsync(ClinicHubFactory copy, ClinicHandle clinic, TimedRequest request) =>
        copy.InScopeAsync(clinic.Id, services => services.Get<ITimedRequests>().ReplaceAsync(request));

    private static Task<TimedAnswer> CancelAsync(ClinicHubFactory copy, ClinicHandle clinic, TimedRequest request) =>
        copy.InScopeAsync(clinic.Id, services => services.Get<ITimedRequests>().CancelAsync(request.Key));

    private static readonly TimedAnswer Waits = new(TimedState.WaitingForItsTime);

    /// <summary>The same key, an hour later and about another thing.</summary>
    private static TimedRequest Later(TimedRequest request) =>
        request with { DueAt = request.DueAt.AddHours(1), UsefulUntil = request.UsefulUntil.AddHours(1), Subject = $"{request.Subject}-moved" };

    [Fact]
    [Trait("Case", "REQ-049")]
    public async Task Replaced_it_runs_once_at_its_new_time_and_never_at_the_old_one()
    {
        var (clinic, request) = await AskedAsync();
        var moved = Later(request);
        (await ReplaceAsync(Trial, clinic, moved)).ShouldBe(Waits);

        MoveTo(Trial, request.DueAt);
        await Trial.RunBackgroundRoundAsync();
        (await StateAsync(Trial, clinic, request)).ShouldBe(Waits);

        MoveTo(Trial, moved.DueAt);
        await Trial.RunBackgroundRoundAsync();
        await Trial.RunBackgroundRoundAsync();
        app.Works.RunsAmong(request.Subject, moved.Subject).ShouldBe([moved.Subject]);
        (await StateAsync(Trial, clinic, request)).ShouldBe(new TimedAnswer(TimedState.Done));
    }

    [Fact]
    [Trait("Case", "REQ-049")]
    public async Task Replacing_what_nobody_asked_for_asks_for_it()
    {
        var clinic = await Data.Clinic();
        var request = NewRequest(Trial);
        (await ReplaceAsync(Trial, clinic, request)).ShouldBe(Waits);
        MoveTo(Trial, request.DueAt);

        await Trial.RunBackgroundRoundAsync();

        app.Works.RunsOf(request.Subject).ShouldBe(1);
    }

    [Fact]
    [Trait("Case", "REQ-067")]
    public async Task Cancelled_it_never_runs_and_waits_again_only_when_it_is_replaced()
    {
        var (clinic, request) = await AskedAsync();
        var cancelled = new TimedAnswer(TimedState.NoLongerNeeded);

        (await CancelAsync(Trial, clinic, request)).ShouldBe(cancelled);
        (await CancelAsync(Trial, clinic, request)).ShouldBe(cancelled);
        (await AskAsync(Trial, clinic, request)).ShouldBe(cancelled, "the first one with a key counts");
        (await CancelAsync(Trial, clinic, NewRequest(Trial))).ShouldBeNull("nobody asked with this key");
        MoveTo(Trial, request.DueAt);
        await Trial.RunBackgroundRoundAsync();
        app.Works.RunsOf(request.Subject).ShouldBe(0);

        var moved = Later(request);
        (await ReplaceAsync(Trial, clinic, moved)).ShouldBe(Waits);
        MoveTo(Trial, moved.DueAt);
        await Trial.RunBackgroundRoundAsync();
        app.Works.RunsAmong(request.Subject, moved.Subject).ShouldBe([moved.Subject]);
    }

    [Fact]
    [Trait("Case", "REQ-068")]
    public async Task One_that_is_done_stays_done_when_it_is_cancelled_and_waits_again_when_it_is_replaced()
    {
        var (clinic, request) = await AskedAsync();
        MoveTo(Trial, request.DueAt);
        await Trial.RunBackgroundRoundAsync();
        var (done, moved) = (new TimedAnswer(TimedState.Done), Later(request));

        (await CancelAsync(Trial, clinic, request)).ShouldBe(done);
        // Nothing moved: not done twice
        (await ReplaceAsync(Trial, clinic, request with { Subject = moved.Subject })).ShouldBe(done);
        (await ReplaceAsync(Trial, clinic, moved)).ShouldBe(Waits);

        // Not before its new time, then once
        await Trial.RunBackgroundRoundAsync();
        app.Works.RunsAmong(request.Subject, moved.Subject).ShouldBe([request.Subject]);
        MoveTo(Trial, moved.DueAt);
        foreach (var _ in Enumerable.Range(0, 2)) await Trial.RunBackgroundRoundAsync();
        app.Works.RunsAmong(request.Subject, moved.Subject).ShouldBe([request.Subject, moved.Subject]);
        (await StateAsync(Trial, clinic, request)).ShouldBe(done);
    }

    [Theory]
    [Trait("Case", "REQ-068")]
    [InlineData(TimedState.Missed)]
    [InlineData(TimedState.Failed)]
    public async Task One_that_was_missed_or_failed_waits_for_its_new_time_when_it_is_replaced(TimedState before)
    {
        var (clinic, request) = await AskedAsync();
        if (before == TimedState.Failed) app.Works.When(request.Subject, _ => throw new InvalidOperationException("example fault"));
        MoveTo(Trial, before == TimedState.Missed ? request.UsefulUntil : request.DueAt);
        await Trial.RunBackgroundRoundAsync();
        (await StateAsync(Trial, clinic, request)).State.ShouldBe(before);
        (await CancelAsync(Trial, clinic, request)).State.ShouldBe(before, "only one that waits is cancelled");

        var moved = Later(request) with { DueAt = Trial.Now().AddHours(1), UsefulUntil = Trial.Now().AddHours(2) };
        (await ReplaceAsync(Trial, clinic, moved)).ShouldBe(Waits, "nothing of the failure before is left");
        MoveTo(Trial, moved.DueAt);
        await Trial.RunBackgroundRoundAsync();

        app.Works.RunsOf(moved.Subject).ShouldBe(1);
        (await StateAsync(Trial, clinic, request)).ShouldBe(new TimedAnswer(TimedState.Done));
    }

    [Fact]
    [Trait("Case", "REQ-068")]
    public async Task One_that_is_being_done_is_left_alone()
    {
        var (clinic, request) = await AskedAsync();
        var (started, finish) = (new TaskCompletionSource(), new TaskCompletionSource());
        app.Works.When(request.Subject, async _ =>
        {
            started.TrySetResult();
            await finish.Task;
        });
        MoveTo(Trial, request.DueAt);
        var round = Trial.RunBackgroundRoundAsync();
        await round.UntilAsync(started.Task, "the task to start");

        (await ReplaceAsync(Trial, clinic, Later(request))).ShouldBe(new TimedAnswer(TimedState.Working));
        (await CancelAsync(Trial, clinic, request)).ShouldBe(new TimedAnswer(TimedState.Working));
        finish.SetResult();
        await round.WaitAsync(OperationsKit.Patience, "the round");

        (await StateAsync(Trial, clinic, request)).ShouldBe(new TimedAnswer(TimedState.Done));
    }

    [Fact]
    [Trait("Case", "REQ-069")]
    public async Task Replaced_at_the_moment_a_round_finds_it_due_it_runs_at_one_of_the_two_times_and_never_at_both()
    {
        var (clinic, request) = await AskedAsync();
        var moved = Later(request);
        MoveTo(Trial, request.DueAt);
        using (var meeting = app.MeetingPoint.Expect("TimedTasks", callers: 2))
        {
            await Task.WhenAll(Trial.RunBackgroundRoundAsync(), ReplaceAsync(Trial, clinic, moved));
            meeting.Held.IsCompletedSuccessfully.ShouldBeTrue("the round and the replacing never met at the table");
        }
        MoveTo(Trial, moved.DueAt);

        await Trial.RunBackgroundRoundAsync();

        app.Works.RunsAmong(request.Subject, moved.Subject).ShouldHaveSingleItem();
        (await StateAsync(Trial, clinic, request)).ShouldBe(new TimedAnswer(TimedState.Done));
    }

    [Fact]
    [Trait("Case", "REQ-064")]
    public async Task Another_clinics_and_another_modules_request_with_the_same_key_is_left_alone()
    {
        var (clinic, request) = await AskedAsync();
        var other = await Data.Clinic();
        var ofAnother = request with { Key = request.Key with { Module = "printouts" }, Subject = $"{request.Subject}-other" };

        (await CancelAsync(Trial, other, request)).ShouldBeNull();
        (await CancelAsync(Trial, clinic, ofAnother)).ShouldBeNull();
        (await ReplaceAsync(Trial, other, Later(request))).ShouldBe(Waits);
        (await ReplaceAsync(Trial, clinic, Later(ofAnother))).ShouldBe(Waits);
        MoveTo(Trial, request.DueAt);
        await Trial.RunBackgroundRoundAsync();

        app.Works.RunsOf(request.Subject).ShouldBe(1);
        (await StateAsync(Trial, other, request)).ShouldBe(Waits);
    }

    [Fact]
    [Trait("Case", "REQ-036")]
    public async Task In_a_real_copy_a_replaced_request_fails_too_and_never_runs()
    {
        var clinic = await Data.Clinic();
        await using var real = app.CreateCopy(isTrial: false);
        var request = NewRequest(real);
        var failed = new TimedAnswer(TimedState.Failed, FailureKind.NotAvailable);

        (await ReplaceAsync(real, clinic, request)).ShouldBe(failed);
        (await ReplaceAsync(real, clinic, Later(request))).ShouldBe(failed);
        MoveTo(real, request.DueAt);
        await real.RunBackgroundRoundAsync();

        app.Works.RunsOf(request.Subject).ShouldBe(0);
    }
}
