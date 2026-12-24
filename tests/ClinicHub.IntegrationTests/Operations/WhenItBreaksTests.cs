using ClinicHub.Application.Common.Abstractions;
using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Operations.Contract;
using ClinicHub.Application.Features.Operations.Requests;
using ClinicHub.Domain.Catalog;
using ClinicHub.Domain.Operations;
using ClinicHub.Infrastructure.Database;
using ClinicHub.IntegrationTests.Access;
using ClinicHub.IntegrationTests.Harness.Builders;
using ClinicHub.IntegrationTests.Harness.Hosting;
using ClinicHub.IntegrationTests.Operations.TestHost;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Shouldly;

namespace ClinicHub.IntegrationTests.Operations;

/// <summary>A broken transaction, a caller who leaves, a process that stops, a work that can't be built and a call that never ends: what is told stays true.</summary>
[Collection(OperationsCollection2.Name)]
[Trait("Area", "operations")]
public class WhenItBreaksTests(OperationsAppFixture app) : IntegrationTest(app)
{
    private const string Phone = "+201000000001";
    private const string Text = "Your visit is tomorrow at 6";
    private static readonly TimeSpan OneSecond = TimeSpan.FromSeconds(1);

    private readonly LetGo letGo = new();

    private ClinicHubFactory Trial => App.Factory;

    /// <summary>What a call that never ends waits for. Disposed, it ends, with a moment to finish what it still does.</summary>
    private sealed class LetGo : IAsyncDisposable
    {
        private readonly TaskCompletionSource source = new();

        public Task Task => source.Task;

        public async ValueTask DisposeAsync()
        {
            if (source.TrySetResult()) await Task.Delay(500);
        }
    }

    private static TimedRequest NewRequest(ClinicHubFactory copy) =>
        new(OperationsKit.NewKey(), ExampleWorks.Name, copy.Now().AddHours(1), copy.Now().AddHours(3), $"example-{Unique.Next()}");

    private static MessageToSend NewMessage(ClinicHubFactory copy) => new(OperationsKit.NewKey(), Phone, Text, copy.Now().AddDays(1));

    private static Task<TimedAnswer> AskAsync(ClinicHubFactory copy, int clinicId, TimedRequest request) =>
        copy.InScopeAsync(clinicId, services => services.Get<ITimedRequests>().AskAsync(request));

    private static Task<TimedAnswer> StateAsync(ClinicHubFactory copy, int clinicId, TimedRequest request) =>
        copy.InScopeAsync(clinicId, services => services.Get<ITimedRequests>().GetAsync(request.Key));

    private static Task<SendAnswer> SendAsync(ClinicHubFactory copy, int? clinicId, MessageToSend message, CancellationToken cancellationToken = default) =>
        copy.InScopeAsync(clinicId, services => services.Get<ISending>().SendAsync(message, cancellationToken));

    private static void MoveTo(ClinicHubFactory copy, DateTime moment) => copy.Clock.Advance(moment - copy.Now());

    private Task<string> SendStateAsync(RequestKey key) =>
        App.QueryDbAsync(db => db.SendRequests.IgnoreQueryFilters().Where(r => r.Key == key.Key).Select(r => r.State).SingleAsync());

    private Task<int> SavedAsync(string name) => App.QueryDbAsync(db => db.Protocols.IgnoreQueryFilters().CountAsync(p => p.Name == name));

    private static async Task SaveAsync(IServiceProvider services, string name)
    {
        var db = services.Get<IAppDbContext>();
        db.Protocols.Add(new Protocol { Name = name });
        await db.SaveChangesAsync();
    }

    private static async Task SwallowAsync(Func<Task> act)
    {
        try
        {
            await act();
        }
        catch (Exception)
        {
            // What a careless handler does
        }
    }

    // ---- A broken transaction ----

    [Theory]
    [Trait("Case", "REQ-070")]
    [InlineData(true)]
    [InlineData(false)]
    public async Task A_command_whose_transaction_broke_never_answers_success_and_nothing_that_waited_for_it_runs(bool commitsAnyway)
    {
        var clinic = await Data.Clinic();
        var name = Unique.Name("Protocol", "بروتوكول");
        var ran = false;
        async Task<Result> Work(IServiceProvider services)
        {
            await SaveAsync(services, name);
            await services.Get<IAfterCommit>().AddAsync(_ =>
            {
                ran = true;
                return Task.CompletedTask;
            });
            await SwallowAsync(() => services.Get<AppDbContext>().Database.ExecuteSqlRawAsync("SELECT 1 / 0"));
            return Result.Success();
        }

        var succeeded = false;
        await SwallowAsync(async () => succeeded = (await Trial.InScopeAsync(clinic.Id, services =>
            services.Get<ISender>().Send<Result>(commitsAnyway ? new ExampleCommandThatCommitsAnyway(Work) : new ExampleCommand(Work)))).IsSuccess);

        succeeded.ShouldBeFalse("nothing was saved");
        ran.ShouldBeFalse("nothing was committed");
        (await SavedAsync(name)).ShouldBe(0);
    }

    [Theory]
    [Trait("Case", "REQ-071")]
    [InlineData(true)]
    [InlineData(false)]
    public async Task A_timed_request_that_could_not_be_written_breaks_nothing_else_of_its_command(bool replaces)
    {
        var clinic = await Data.Clinic();
        var name = Unique.Name("Protocol", "بروتوكول");
        // No text column of the database takes it
        var wrong = NewRequest(Trial) with { Subject = "example\0" };

        var result = await Trial.InScopeAsync(clinic.Id, services => services.Get<ISender>().Send(new ExampleCommand(async inner =>
        {
            var timed = inner.Get<ITimedRequests>();
            await Should.ThrowAsync<Exception>(() => replaces ? timed.ReplaceAsync(wrong) : timed.AskAsync(wrong));
            await SaveAsync(inner, name);
            return Result.Success();
        })));

        result.IsSuccess.ShouldBeTrue();
        (await SavedAsync(name)).ShouldBe(1);
    }

    // ---- The clinic of what waits for a commit ----

    [Fact]
    [Trait("Case", "REQ-072")]
    public async Task What_waits_for_a_commit_runs_in_the_clinic_it_was_queued_in_or_in_none()
    {
        var (a, b) = (await Data.Clinic(), await Data.Clinic());
        var name = Unique.Name("Protocol", "بروتوكول");
        var seen = new List<(int? Clinic, int Found)>();
        int? afterwards = -1;

        await Trial.InScopeAsync(null, async services =>
        {
            Task QueueAsync() => services.Get<IAfterCommit>().AddAsync(async token =>
                seen.Add((services.Get<IClinicContext>().ClinicId, await services.Get<IAppDbContext>().Protocols.CountAsync(p => p.Name == name, token))));
            (await services.Get<ISender>().Send(new ExampleCommand(async inner =>
            {
                foreach (var clinic in new[] { a, b })
                    using (inner.Get<IClinicScope>().Use(clinic.Id))
                    {
                        if (clinic == a) await SaveAsync(inner, name);
                        await QueueAsync();
                    }
                await QueueAsync();
                return Result.Success();
            }))).IsSuccess.ShouldBeTrue();
            afterwards = services.Get<IClinicContext>().ClinicId;
        });

        seen.ShouldBe([(a.Id, 1), (b.Id, 0), (null, 0)]);
        afterwards.ShouldBeNull();
    }

    // ---- A trial copy's answer in a real one ----

    [Theory]
    [Trait("Case", "REQ-073")]
    [InlineData(false)]
    [InlineData(true)]
    public async Task What_a_trial_copy_said_without_a_carrier_is_not_delivered_in_a_real_one(bool withCarrier)
    {
        var clinic = await Data.Clinic();
        var message = NewMessage(Trial);
        var code = new CodeToSend(OperationsKit.NewKey(), Phone, "482913", message.UsefulUntil);
        (await SendAsync(Trial, clinic.Id, message)).State.ShouldBe(SendState.Sent);
        await Trial.InScopeAsync(clinic.Id, services => services.Get<ISending>().SendAsync(code));

        await using var real = app.CreateCopy(isTrial: false, withCarrier ? new ExampleCarrier() : null);

        (await SendAsync(real, clinic.Id, message)).State.ShouldBe(SendState.NotDelivered);
        var ofTheCode = await real.InScopeAsync(clinic.Id, services => services.Get<ISending>().SendAsync(code));
        ofTheCode.State.ShouldBe(SendState.NotDelivered);
        ofTheCode.CodeForScreen.ShouldBeNull();
        // The trial copy still says what it said
        (await SendAsync(Trial, clinic.Id, message)).State.ShouldBe(SendState.Sent);
    }

    [Fact]
    [Trait("Case", "REQ-073")]
    public async Task What_a_carrier_really_took_in_a_trial_copy_stays_sent_in_a_real_one()
    {
        await using var trial = app.CreateCopy(isTrial: true, new ExampleCarrier());
        var message = NewMessage(trial);
        await SendAsync(trial, null, message);
        await using var real = app.CreateCopy(isTrial: false);

        (await SendAsync(real, null, message)).ShouldBe(new SendAnswer(SendState.Sent));
    }

    // ---- Never twice ----

    [Fact]
    [Trait("Case", "REQ-074")]
    public async Task The_carrier_is_called_with_the_request_already_saved_and_a_caller_who_leaves_changes_nothing()
    {
        var carrier = new ExampleCarrier();
        await using var copy = app.CreateCopy(isTrial: false, carrier);
        var message = NewMessage(copy);
        using var caller = new CancellationTokenSource();
        string whileCarried = null;
        carrier.Then = async _ =>
        {
            whileCarried = await App.QueryDbAsync(db => db.SendRequests.IgnoreQueryFilters().Where(r => r.Key == message.Key.Key).Select(r => r.State).SingleOrDefaultAsync());
            await caller.CancelAsync();
            return new SendAnswer(SendState.Sent);
        };

        await SwallowAsync(() => SendAsync(copy, null, message, caller.Token));
        var again = await SendAsync(copy, null, message);

        whileCarried.ShouldBe("waiting");
        again.ShouldBe(new SendAnswer(SendState.Sent));
        carrier.Carried.Count.ShouldBe(1);
    }

    [Theory]
    [Trait("Case", "REQ-078")]
    [InlineData(29, 3_600, "waiting")]
    [InlineData(31, 3_600, "unknown")]
    [InlineData(10, 10, "unknown")]
    public async Task A_message_left_waiting_is_not_known_after_the_carriers_time_or_its_own_and_is_not_sent_again(int secondsLater, int usefulSeconds, string expected)
    {
        var clinic = await Data.Clinic();
        var carrier = new ExampleCarrier();
        await using var copy = app.CreateCopy(isTrial: false, carrier);
        var keys = new Dictionary<int, RequestKey>();
        foreach (int? place in new int?[] { clinic.Id, null })
        {
            var key = keys[place ?? 0] = OperationsKit.NewKey();
            // What a stop between the commit and the answer leaves behind
            await copy.InScopeAsync(place, async services =>
            {
                var db = services.Get<IAppDbContext>();
                db.SendRequests.Add(new SendRequest { Module = key.Module, Key = key.Key, State = "waiting", UsefulUntil = copy.Now().AddSeconds(usefulSeconds) });
                await db.SaveChangesAsync();
            });
        }

        copy.Clock.Advance(secondsLater * OneSecond);
        await copy.RunBackgroundRoundAsync();

        foreach (var (place, key) in keys)
        {
            (await SendStateAsync(key)).ShouldBe(expected);
            (await SendAsync(copy, place == 0 ? null : place, NewMessage(copy) with { Key = key })).State.ToString().ToLowerInvariant().ShouldBe(expected);
        }
        carrier.Carried.ShouldBeEmpty();
    }

    [Fact]
    [Trait("Case", "REQ-079")]
    public async Task A_carrier_that_never_answers_is_not_known_after_30_seconds_and_holds_nothing_until_then()
    {
        var carrier = new ExampleCarrier();
        await using var copy = app.CreateCopy(isTrial: false, carrier);
        var message = NewMessage(copy);
        var called = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
        // Whatever this test comes to, the call ends with it: one left behind may hold a connection
        await using var end = letGo;
        CancellationToken told = default;
        carrier.Then = async token =>
        {
            told = token;
            called.TrySetResult();
            await letGo.Task;
            return new SendAnswer(SendState.Sent);
        };

        var sending = SendAsync(copy, null, message);
        await sending.UntilAsync(called.Task, "the carrier to be called");
        // Nobody waits for it: the same request answers at once
        (await SendAsync(copy, null, message).WaitAsync(OperationsKit.Patience, "the same request beside it")).ShouldBe(new SendAnswer(SendState.Waiting));
        copy.Clock.Advance(29 * OneSecond);
        sending.IsCompleted.ShouldBeFalse();
        told.IsCancellationRequested.ShouldBeFalse();
        await copy.PassUntilAsync(sending, "the carrier's time to end");

        (await sending).ShouldBe(new SendAnswer(SendState.Unknown));
        told.IsCancellationRequested.ShouldBeTrue("it is told to stop");
        (await SendStateAsync(message.Key)).ShouldBe("unknown");
        carrier.Carried.Count.ShouldBe(1);
    }

    [Fact]
    [Trait("Case", "REQ-098")]
    public async Task What_a_carrier_says_after_a_round_gave_its_message_up_takes_the_place_of_not_known_and_a_round_changes_nothing_else()
    {
        var carrier = new ExampleCarrier();
        await using var copy = app.CreateCopy(isTrial: false, carrier);
        var message = NewMessage(copy) with { UsefulUntil = copy.Now().AddSeconds(5) };
        var called = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
        await using var end = letGo;
        carrier.Then = async _ =>
        {
            called.TrySetResult();
            await letGo.Task;
            return new SendAnswer(SendState.Sent);
        };
        var sending = SendAsync(copy, null, message);
        await sending.UntilAsync(called.Task, "the carrier to be called");
        copy.Clock.Advance(10 * OneSecond);
        await copy.RunBackgroundRoundAsync();
        (await SendStateAsync(message.Key)).ShouldBe("unknown");

        await letGo.DisposeAsync();

        (await sending.WaitAsync(OperationsKit.Patience)).ShouldBe(new SendAnswer(SendState.Sent));
        (await SendStateAsync(message.Key)).ShouldBe("sent");
        copy.Clock.Advance(TimeSpan.FromDays(1));
        await copy.RunBackgroundRoundAsync();
        (await SendAsync(copy, null, message)).ShouldBe(new SendAnswer(SendState.Sent));
        carrier.Carried.Count.ShouldBe(1);
    }

    [Fact]
    [Trait("Case", "REQ-100")]
    public async Task What_became_of_a_message_can_be_asked_later_and_asking_sends_nothing()
    {
        var clinic = await Data.Clinic();
        var other = await Data.Clinic();
        var carrier = new ExampleCarrier();
        await using var copy = app.CreateCopy(isTrial: false, carrier);
        Task<SendAnswer> AskAboutAsync(int clinicId, RequestKey key) => copy.InScopeAsync(clinicId, services => services.Get<ISending>().GetAsync(key));

        foreach (var (then, expected) in new (Func<CancellationToken, Task<SendAnswer>>, SendAnswer)[]
        {
            (_ => Task.FromResult(new SendAnswer(SendState.Sent)), new SendAnswer(SendState.Sent)),
            (_ => throw new InvalidOperationException("example fault"), new SendAnswer(SendState.NotDelivered, FailureKind.Fault)),
        })
        {
            carrier.Then = then;
            var message = NewMessage(copy);
            var before = carrier.Carried.Count;
            (await AskAboutAsync(clinic.Id, message.Key)).ShouldBeNull("nobody asked yet");
            await copy.InScopeAsync(clinic.Id, services => services.Get<ISender>().Send(new ExampleCommand(async inner =>
            {
                await inner.Get<ISending>().SendAsync(message);
                (await inner.Get<ISending>().GetAsync(message.Key)).ShouldBe(new SendAnswer(SendState.Waiting));
                return Result.Success();
            })));

            (await AskAboutAsync(clinic.Id, message.Key)).ShouldBe(expected);
            (await AskAboutAsync(other.Id, message.Key)).ShouldBeNull("another clinic's");
            (carrier.Carried.Count - before).ShouldBe(1);
        }
    }

    [Fact]
    [Trait("Case", "REQ-100")]
    public async Task Asked_what_became_of_it_a_code_is_never_told_again_and_a_trial_copys_answer_is_none_in_a_real_one()
    {
        var clinic = await Data.Clinic();
        var code = new CodeToSend(OperationsKit.NewKey(), Phone, "482913", Trial.Now().AddMinutes(10));
        (await Trial.InScopeAsync(clinic.Id, services => services.Get<ISending>().SendAsync(code))).CodeForScreen.ShouldBe(code.Code);

        (await Trial.InScopeAsync(clinic.Id, services => services.Get<ISending>().GetAsync(code.Key))).ShouldBe(new SendAnswer(SendState.Sent));
        await using var real = app.CreateCopy(isTrial: false);
        (await real.InScopeAsync(clinic.Id, services => services.Get<ISending>().GetAsync(code.Key))).ShouldBe(new SendAnswer(SendState.NotDelivered, FailureKind.NotAvailable));
    }

    // ---- The end of a task ----

    [Fact]
    [Trait("Case", "REQ-080")]
    public async Task A_second_process_that_starts_leaves_a_task_that_runs_in_the_first_one_alone()
    {
        var clinic = await Data.Clinic();
        var request = NewRequest(Trial);
        await AskAsync(Trial, clinic.Id, request);
        var (started, finish) = (new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously), new TaskCompletionSource());
        app.Works.When(request.Subject, async _ =>
        {
            started.TrySetResult();
            await finish.Task;
        });
        MoveTo(Trial, request.DueAt);
        var first = Trial.RunBackgroundRoundAsync();
        await first.UntilAsync(started.Task, "the task to start");

        await using var second = app.CreateCopy();
        MoveTo(second, Trial.Now().AddMinutes(1));
        await second.RunBackgroundRoundAsync();
        (await StateAsync(second, clinic.Id, request)).ShouldBe(new TimedAnswer(TimedState.Working));
        finish.SetResult();
        await first.WaitAsync(OperationsKit.Patience, "the first round");

        (await StateAsync(Trial, clinic.Id, request)).ShouldBe(new TimedAnswer(TimedState.Done));
        app.Works.RunsOf(request.Subject).ShouldBe(1);
    }

    [Fact]
    [Trait("Case", "REQ-081")]
    public async Task A_task_left_by_a_process_that_stopped_is_interrupted_once_its_time_to_run_is_over_also_with_no_new_start()
    {
        var clinic = await Data.Clinic();
        var request = NewRequest(Trial);
        await AskAsync(Trial, clinic.Id, request);
        MoveTo(Trial, request.DueAt);
        (await App.OutsideTheApp.ExecuteAsync("""UPDATE "TimedTasks" SET "State" = 'working', "UpdatedAt" = @p1 WHERE "Key" = @p0""", request.Key.Key, Trial.Now())).ShouldBe(1);

        Trial.Clock.Advance(TimeSpan.FromMinutes(6));
        await Trial.RunBackgroundRoundAsync();
        (await StateAsync(Trial, clinic.Id, request)).ShouldBe(new TimedAnswer(TimedState.Working));

        Trial.Clock.Advance(OneSecond);
        await Trial.RunBackgroundRoundAsync();
        (await StateAsync(Trial, clinic.Id, request)).ShouldBe(new TimedAnswer(TimedState.Failed, FailureKind.Interrupted));
        app.Works.RunsOf(request.Subject).ShouldBe(0);
    }

    [Theory]
    [Trait("Case", "REQ-082")]
    [InlineData(true)]
    [InlineData(false)]
    public async Task When_the_application_stops_as_a_task_ends_its_end_is_still_written(bool succeeds)
    {
        var clinic = await Data.Clinic();
        var request = NewRequest(Trial);
        await AskAsync(Trial, clinic.Id, request);
        using var stopping = new CancellationTokenSource();
        app.Works.WhenItGives(request.Subject, async _ =>
        {
            await stopping.CancelAsync();
            return succeeds ? Result.Success() : CommonErrors.Conflict;
        });
        MoveTo(Trial, request.DueAt);

        await SwallowAsync(() => Trial.RunBackgroundRoundAsync(stopping.Token));

        (await StateAsync(Trial, clinic.Id, request)).ShouldBe(succeeds ? new TimedAnswer(TimedState.Done) : new TimedAnswer(TimedState.Failed, FailureKind.Refused));
    }

    [Fact]
    [Trait("Case", "REQ-083")]
    public async Task A_task_that_never_ends_has_failed_after_5_minutes_with_a_reason_of_its_own_and_the_next_one_runs()
    {
        var clinic = await Data.Clinic();
        var request = NewRequest(Trial);
        var next = NewRequest(Trial) with { DueAt = request.DueAt + OneSecond };
        foreach (var asked in new[] { request, next }) await AskAsync(Trial, clinic.Id, asked);
        var started = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
        await using var end = letGo;
        var name = Unique.Name("Protocol", "بروتوكول");
        app.Works.When(request.Subject, async services =>
        {
            await SaveAsync(services, name);
            started.TrySetResult();
            await letGo.Task;
        });
        MoveTo(Trial, next.DueAt);

        var round = Trial.RunBackgroundRoundAsync();
        await round.UntilAsync(started.Task, "the task to start");
        Trial.Clock.Advance(TimeSpan.FromMinutes(5) - OneSecond);
        (await StateAsync(Trial, clinic.Id, request)).ShouldBe(new TimedAnswer(TimedState.Working));
        app.Works.TokenOf(request.Subject).IsCancellationRequested.ShouldBeFalse();
        await Trial.PassUntilAsync(round, "the task's time to end");

        (await StateAsync(Trial, clinic.Id, request)).ShouldBe(new TimedAnswer(TimedState.Failed, FailureKind.TookTooLong));
        app.Works.TokenOf(request.Subject).IsCancellationRequested.ShouldBeTrue("it is told to stop");
        (await StateAsync(Trial, clinic.Id, next)).ShouldBe(new TimedAnswer(TimedState.Done));

        // It ends after all, well, and too late: nothing it saved is kept, and its state stays
        await letGo.DisposeAsync();
        (await StateAsync(Trial, clinic.Id, request)).ShouldBe(new TimedAnswer(TimedState.Failed, FailureKind.TookTooLong));
        (await SavedAsync(name)).ShouldBe(0);
    }

    [Fact]
    [Trait("Case", "REQ-099")]
    public async Task A_run_given_up_that_ends_late_does_not_close_the_one_that_took_its_place()
    {
        var clinic = await Data.Clinic();
        var request = NewRequest(Trial);
        await AskAsync(Trial, clinic.Id, request);
        var (late, own) = (Unique.Name("Protocol", "بروتوكول"), Unique.Name("Protocol", "بروتوكول"));
        TaskCompletionSource NewMoment() => new(TaskCreationOptions.RunContinuationsAsynchronously);
        var (firstStarted, secondStarted, secondEnds) = (NewMoment(), NewMoment(), NewMoment());
        await using var end = letGo;
        app.Works.When(request.Subject, async services =>
        {
            await SaveAsync(services, late);
            firstStarted.TrySetResult();
            await letGo.Task;
        });
        MoveTo(Trial, request.DueAt);
        var first = Trial.RunBackgroundRoundAsync();
        await first.UntilAsync(firstStarted.Task, "the first run to start");
        Trial.Clock.Advance(TimeSpan.FromMinutes(5) - OneSecond);
        await Trial.PassUntilAsync(first, "the first run's time to end");

        var again = request with { DueAt = Trial.Now().AddMinutes(1), UsefulUntil = Trial.Now().AddHours(1), Subject = $"example-{Unique.Next()}" };
        (await Trial.InScopeAsync(clinic.Id, services => services.Get<ITimedRequests>().ReplaceAsync(again))).ShouldBe(new TimedAnswer(TimedState.WaitingForItsTime));
        app.Works.When(again.Subject, async services =>
        {
            await SaveAsync(services, own);
            secondStarted.TrySetResult();
            await secondEnds.Task;
        });
        MoveTo(Trial, again.DueAt);
        var second = Trial.RunBackgroundRoundAsync();
        try
        {
            await second.UntilAsync(secondStarted.Task, "the second run to start");
            // The first one ends now, well
            await letGo.DisposeAsync();
            (await StateAsync(Trial, clinic.Id, request)).ShouldBe(new TimedAnswer(TimedState.Working));
        }
        finally
        {
            secondEnds.TrySetResult();
        }
        await second.WaitAsync(OperationsKit.Patience, "the second round");

        (await StateAsync(Trial, clinic.Id, request)).ShouldBe(new TimedAnswer(TimedState.Done));
        (await SavedAsync(late)).ShouldBe(0);
        (await SavedAsync(own)).ShouldBe(1);
    }

    public enum HowItEnds { Well, Refused, Throws }

    [Theory]
    [Trait("Case", "REQ-088")]
    [InlineData(HowItEnds.Well, TimedState.Done, null)]
    [InlineData(HowItEnds.Refused, TimedState.Failed, FailureKind.Refused)]
    [InlineData(HowItEnds.Throws, TimedState.Failed, FailureKind.Fault)]
    public async Task What_a_task_saved_stays_only_when_it_ended_well(HowItEnds how, TimedState state, FailureKind? failure)
    {
        var clinic = await Data.Clinic();
        var request = NewRequest(Trial);
        await AskAsync(Trial, clinic.Id, request);
        var name = Unique.Name("Protocol", "بروتوكول");
        app.Works.WhenItGives(request.Subject, async services =>
        {
            await SaveAsync(services, name);
            return how switch
            {
                HowItEnds.Well => Result.Success(),
                HowItEnds.Refused => CommonErrors.Conflict,
                _ => throw new InvalidOperationException("example fault"),
            };
        });
        MoveTo(Trial, request.DueAt);

        await Trial.RunBackgroundRoundAsync();

        (await StateAsync(Trial, clinic.Id, request)).ShouldBe(new TimedAnswer(state, failure));
        (await SavedAsync(name)).ShouldBe(how == HowItEnds.Well ? 1 : 0);
    }

    [Fact]
    [Trait("Case", "REQ-089")]
    public async Task A_task_the_application_stops_in_the_middle_of_is_interrupted_at_once_and_what_it_saved_is_gone()
    {
        var clinic = await Data.Clinic();
        var request = NewRequest(Trial);
        await AskAsync(Trial, clinic.Id, request);
        var name = Unique.Name("Protocol", "بروتوكول");
        using var stopping = new CancellationTokenSource();
        app.Works.When(request.Subject, async services =>
        {
            await SaveAsync(services, name);
            await stopping.CancelAsync();
            app.Works.TokenOf(request.Subject).ThrowIfCancellationRequested();
        });
        MoveTo(Trial, request.DueAt);

        await SwallowAsync(() => Trial.RunBackgroundRoundAsync(stopping.Token));

        (await StateAsync(Trial, clinic.Id, request)).ShouldBe(new TimedAnswer(TimedState.Failed, FailureKind.Interrupted));
        (await SavedAsync(name)).ShouldBe(0);
    }

    // ---- One module's fault ----

    [Fact]
    [Trait("Case", "REQ-084")]
    public async Task A_work_that_can_not_be_built_fails_its_own_task_and_the_other_modules_run()
    {
        var clinic = await Data.Clinic();
        await using var copy = app.CreateCopy(services: services => services.AddTimedWork<ExampleBrokenWork>(ExampleBrokenWork.WorkName));
        var broken = NewRequest(copy) with { Work = ExampleBrokenWork.WorkName };
        var other = NewRequest(copy) with { DueAt = broken.DueAt + OneSecond };
        foreach (var asked in new[] { broken, other }) await AskAsync(copy, clinic.Id, asked);
        MoveTo(copy, other.DueAt);

        await copy.RunBackgroundRoundAsync();

        (await StateAsync(copy, clinic.Id, broken)).ShouldBe(new TimedAnswer(TimedState.Failed, FailureKind.Fault));
        (await StateAsync(copy, clinic.Id, other)).ShouldBe(new TimedAnswer(TimedState.Done));
    }

    // ---- What can't be right ----

    [Theory]
    [Trait("Case", "REQ-085")]
    [InlineData("examples.remindd", 1)]
    [InlineData(ExampleWorks.Name, 0)]
    [InlineData(ExampleWorks.Name, -1)]
    public async Task A_work_nobody_registered_or_a_time_to_be_useful_that_is_over_before_it_starts_throws(string work, int usefulSeconds)
    {
        var clinic = await Data.Clinic();
        var request = NewRequest(Trial);
        var wrong = request with { Work = work, UsefulUntil = request.DueAt.AddSeconds(usefulSeconds) };

        await Should.ThrowAsync<Exception>(() => AskAsync(Trial, clinic.Id, wrong));
        await Should.ThrowAsync<Exception>(() => Trial.InScopeAsync(clinic.Id, services => services.Get<ITimedRequests>().ReplaceAsync(wrong)));

        (await StateAsync(Trial, clinic.Id, wrong)).ShouldBeNull();
    }

    [Fact]
    [Trait("Case", "REQ-090")]
    public async Task A_subject_over_200_letters_or_an_outcomes_name_over_50_throws_and_the_longest_are_taken()
    {
        var clinic = await Data.Clinic();
        var longest = NewRequest(Trial) with { Subject = new string('s', 200) };
        var tooLong = NewRequest(Trial) with { Subject = new string('s', 201) };
        Task TellAsync(string what) => Trial.InScopeAsync(clinic.Id, services => services.Get<IOutcomes>().ReportAsync(new Outcome.Success(what)));

        (await AskAsync(Trial, clinic.Id, longest)).State.ShouldBe(TimedState.WaitingForItsTime);
        await TellAsync(new string('w', 50));

        await Should.ThrowAsync<ArgumentException>(() => AskAsync(Trial, clinic.Id, tooLong));
        await Should.ThrowAsync<ArgumentException>(() => TellAsync(new string('w', 51)));
        (await StateAsync(Trial, clinic.Id, tooLong)).ShouldBeNull();
    }

    [Fact]
    [Trait("Case", "REQ-086")]
    public void Two_works_with_one_name_stop_the_application_from_starting() =>
        Should.Throw<Exception>(() => app.CreateCopy(services: services => services.AddTimedWork<ExampleWork>(ExampleWorks.Name)).Dispose());
}
