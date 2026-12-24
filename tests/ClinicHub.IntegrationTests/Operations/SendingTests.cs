using ClinicHub.Application.Common.Abstractions;
using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Operations.Contract;
using ClinicHub.Domain.Operations;
using ClinicHub.IntegrationTests.Access;
using ClinicHub.IntegrationTests.Harness.Builders;
using ClinicHub.IntegrationTests.Harness.Databases;
using ClinicHub.IntegrationTests.Harness.Hosting;
using ClinicHub.IntegrationTests.Operations.TestHost;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Shouldly;

namespace ClinicHub.IntegrationTests.Operations;

/// <summary><see cref="ISending"/> until a carrier exists: what it answers in a trial copy and in a real one, one key one request, and where a code never goes.</summary>
[Collection(OperationsCollection.Name)]
[Trait("Area", "operations")]
public class SendingTests(OperationsAppFixture app) : IntegrationTest(app)
{
    private const string Text = "Your visit is tomorrow at 6";

    private DateTime Tomorrow => App.Factory.Now().AddDays(1);

    private static Task<SendAnswer> SendAsync(ClinicHubFactory copy, int? clinicId, MessageToSend message) =>
        copy.InScopeAsync(clinicId, services => services.Get<ISending>().SendAsync(message));

    private static Task<SendAnswer> SendAsync(ClinicHubFactory copy, int? clinicId, CodeToSend code) =>
        copy.InScopeAsync(clinicId, services => services.Get<ISending>().SendAsync(code));

    private Task<List<SendRequest>> RowsAsync(string key) =>
        App.QueryDbAsync(db => db.SendRequests.IgnoreQueryFilters().AsNoTracking().Where(r => r.Key == key).ToListAsync());

    [Fact]
    [Trait("Tier", "Smoke")]
    [Trait("Case", "REQ-001")]
    public async Task In_a_trial_copy_without_a_carrier_a_code_is_sent_and_comes_back_for_the_screen()
    {
        var answer = await SendAsync(App.Factory, null, new CodeToSend(OperationsKit.NewKey(), "+201000000001", "482913", Tomorrow));

        answer.ShouldBe(new SendAnswer(SendState.Sent, CodeForScreen: "482913"));
    }

    [Fact]
    [Trait("Case", "REQ-001")]
    public async Task In_a_trial_copy_without_a_carrier_a_message_is_sent_with_nothing_for_the_screen()
    {
        var clinic = await Data.Clinic();

        var answer = await SendAsync(App.Factory, clinic.Id, new MessageToSend(OperationsKit.NewKey(), "+201000000001", Text, Tomorrow));

        answer.ShouldBe(new SendAnswer(SendState.Sent));
    }

    [Fact]
    [Trait("Tier", "Smoke")]
    [Trait("Case", "REQ-002")]
    public async Task In_a_real_copy_without_a_carrier_nothing_is_delivered_and_the_code_is_in_no_answer()
    {
        await using var real = app.CreateCopy(isTrial: false);
        var notDelivered = new SendAnswer(SendState.NotDelivered, FailureKind.NotAvailable);

        (await SendAsync(real, null, new CodeToSend(OperationsKit.NewKey(), "+201000000001", "482913", Tomorrow))).ShouldBe(notDelivered);
        (await SendAsync(real, null, new MessageToSend(OperationsKit.NewKey(), "+201000000001", Text, Tomorrow))).ShouldBe(notDelivered);
    }

    [Fact]
    [Trait("Case", "REQ-002")]
    public async Task In_a_real_copy_with_a_carrier_the_code_reaches_the_phone_and_no_answer()
    {
        var carrier = new ExampleCarrier();
        await using var real = app.CreateCopy(isTrial: false, carrier);

        var answer = await SendAsync(real, null, new CodeToSend(OperationsKit.NewKey(), "+201000000001", "482913", Tomorrow));

        answer.ShouldBe(new SendAnswer(SendState.Sent));
        var (phone, text) = carrier.Carried.ShouldHaveSingleItem();
        phone.ShouldBe("+201000000001");
        text.ShouldContain("482913");
    }

    [Theory]
    [Trait("Case", "REQ-003")]
    [InlineData(true, false)]
    [InlineData(false, false)]
    [InlineData(false, true)]
    public async Task A_code_and_a_text_are_in_no_table_and_no_log_line(bool isTrial, bool hasCarrier)
    {
        // Long enough to be nowhere by chance
        var code = $"90817263544536{Unique.Next():D6}";
        var text = $"Example text {Guid.NewGuid():N}";
        var phone = Unique.Phone();
        var key = OperationsKit.NewKey();
        var logs = new CapturedLogs();
        await using var copy = app.CreateCopy(isTrial, hasCarrier ? new ExampleCarrier() : null, logs: logs);

        await SendAsync(copy, null, new CodeToSend(key, phone, code, Tomorrow));
        await SendAsync(copy, null, new MessageToSend(OperationsKit.NewKey(), phone, text, Tomorrow));

        var tables = new EveryTable(copy.ConnectionString);
        // The search finds what is there, and the lowest level is heard
        (await tables.HoldingAsync(key.Key)).ShouldBe(["SendRequests"]);
        logs.All.ShouldContain(e => e.Level <= LogLevel.Debug && e.Category.StartsWith("Microsoft.EntityFrameworkCore.Database.Command"));
        foreach (var secret in new[] { code, text, phone })
            (await tables.HoldingAsync(secret)).ShouldBeEmpty();
        foreach (var secret in new[] { code, text, phone })
            logs.All.Where(e => e.Message.Contains(secret) || e.Exception?.Contains(secret) == true).ShouldBeEmpty();
    }

    [Theory]
    [Trait("Case", "REQ-006")]
    [Trait("Case", "REQ-007")]
    [InlineData(true)]
    [InlineData(false)]
    public async Task The_same_key_twice_at_the_same_moment_is_one_request_and_both_get_its_state(bool inAClinic)
    {
        int? clinicId = inAClinic ? (await Data.Clinic()).Id : null;
        var message = new MessageToSend(OperationsKit.NewKey(), "+201000000001", Text, Tomorrow);
        using var meeting = app.MeetingPoint.Expect("SendRequests", callers: 2);

        var answers = await Task.WhenAll(SendAsync(App.Factory, clinicId, message), SendAsync(App.Factory, clinicId, message));

        meeting.Held.IsCompletedSuccessfully.ShouldBeTrue("the two calls never met at the table");
        // The other one gets the state there is: it waits as long as the first is on its way
        answers.ShouldContain(new SendAnswer(SendState.Sent));
        answers.Except([new SendAnswer(SendState.Sent), new SendAnswer(SendState.Waiting)]).ShouldBeEmpty();
        (await SendAsync(App.Factory, clinicId, message)).ShouldBe(new SendAnswer(SendState.Sent));
        var row = (await RowsAsync(message.Key.Key)).ShouldHaveSingleItem();
        row.ClinicId.ShouldBe(clinicId);
        row.State.ShouldBe("sent");
    }

    [Theory]
    [Trait("Case", "REQ-006")]
    [Trait("Case", "REQ-007")]
    [InlineData(true)]
    [InlineData(false)]
    public async Task The_same_key_twice_at_the_same_moment_reaches_the_phone_once(bool inAClinic)
    {
        int? clinicId = inAClinic ? (await Data.Clinic()).Id : null;
        var carrier = new ExampleCarrier();
        await using var copy = app.CreateCopy(carrier: carrier);
        var message = new MessageToSend(OperationsKit.NewKey(), "+201000000001", Text, Tomorrow);
        using var meeting = app.MeetingPoint.Expect("SendRequests", callers: 2);

        await Task.WhenAll(SendAsync(copy, clinicId, message), SendAsync(copy, clinicId, message));

        meeting.Held.IsCompletedSuccessfully.ShouldBeTrue("the two calls never met at the table");
        carrier.Carried.ShouldHaveSingleItem();
    }

    [Fact]
    [Trait("Case", "REQ-008")]
    public async Task The_same_key_from_another_clinic_another_module_or_no_clinic_is_a_request_of_its_own()
    {
        var a = await Data.Clinic();
        var b = await Data.Clinic();
        var key = OperationsKit.NewKey();
        var now = App.Factory.Now();
        MessageToSend Message(string module, DateTime usefulUntil) => new(key with { Module = module }, "+201000000001", Text, usefulUntil);

        // The first is too late: whoever got its state would show it
        (await SendAsync(App.Factory, a.Id, Message("examples", now))).State.ShouldBe(SendState.TooLate);
        (await SendAsync(App.Factory, b.Id, Message("examples", Tomorrow))).ShouldBe(new SendAnswer(SendState.Sent));
        (await SendAsync(App.Factory, null, Message("examples", Tomorrow))).ShouldBe(new SendAnswer(SendState.Sent));
        (await SendAsync(App.Factory, a.Id, Message("printouts", Tomorrow))).ShouldBe(new SendAnswer(SendState.Sent));

        (await RowsAsync(key.Key)).Select(r => (r.ClinicId, r.Module, r.State)).ShouldBe(
            [(a.Id, "examples", "tooLate"), (b.Id, "examples", "sent"), (null, "examples", "sent"), (a.Id, "printouts", "sent")], ignoreOrder: true);
        // Each clinic, and no clinic, sees its own only
        foreach (var (clinicId, seen) in new (int?, int)[] { (a.Id, 2), (b.Id, 1), (null, 1) })
            (await App.Factory.InScopeAsync(clinicId, s => s.Get<IAppDbContext>().SendRequests.CountAsync(r => r.Key == key.Key))).ShouldBe(seen);
    }

    [Fact]
    [Trait("Case", "REQ-009")]
    public async Task The_same_key_with_another_text_number_or_time_leaves_the_first_as_it_was()
    {
        var carrier = new ExampleCarrier();
        await using var copy = app.CreateCopy(carrier: carrier);
        var first = new MessageToSend(OperationsKit.NewKey(), "+201000000001", Text, Tomorrow);
        await SendAsync(copy, null, first);
        var before = (await RowsAsync(first.Key.Key)).ShouldHaveSingleItem();
        copy.Clock.Advance(TimeSpan.FromMinutes(1));

        var answer = await SendAsync(copy, null, new MessageToSend(first.Key, "+201000000002", "Another text", copy.Now()));

        answer.ShouldBe(new SendAnswer(SendState.Sent));
        carrier.Carried.ShouldBe([(first.Phone, first.Text)]);
        (await RowsAsync(first.Key.Key)).ShouldHaveSingleItem().ShouldBeEquivalentTo(before);
    }

    [Fact]
    [Trait("Case", "REQ-010")]
    public async Task A_request_whose_equal_first_one_rolls_back_at_the_same_moment_is_made()
    {
        var clinic = await Data.Clinic();
        var first = new MessageToSend(OperationsKit.NewKey(), "+201000000001", Text, Tomorrow);
        var second = first with { UsefulUntil = Tomorrow.AddHours(1) };
        var asked = new TaskCompletionSource();
        var rollBack = new TaskCompletionSource();

        var losing = App.Factory.InScopeAsync(clinic.Id, services => services.Get<ITransactionRunner>().RunAsync(async _ =>
        {
            var answer = await services.Get<ISending>().SendAsync(first);
            asked.SetResult();
            await rollBack.Task;
            return answer;
        }, commit: _ => false));
        await losing.UntilAsync(asked.Task, "the first request");
        using var arrival = app.MeetingPoint.Expect("SendRequests", callers: 1);
        var winning = SendAsync(App.Factory, clinic.Id, second);
        await winning.UntilAsync(arrival.Held, "the second request to reach the table");
        rollBack.SetResult();

        await losing.WaitAsync(OperationsKit.Patience, "the first request's rollback");
        (await winning.WaitAsync(OperationsKit.Patience, "the second request")).ShouldBe(new SendAnswer(SendState.Sent));
        (await RowsAsync(first.Key.Key)).ShouldHaveSingleItem().UsefulUntil.ShouldBe(second.UsefulUntil);
    }

    [Fact]
    [Trait("Case", "REQ-014")]
    public async Task A_code_asked_for_again_with_the_same_key_gets_the_state_and_no_code()
    {
        var code = new CodeToSend(OperationsKit.NewKey(), "+201000000001", "482913", Tomorrow);
        (await SendAsync(App.Factory, null, code)).CodeForScreen.ShouldBe("482913");

        (await SendAsync(App.Factory, null, code with { Code = "775510" })).ShouldBe(new SendAnswer(SendState.Sent));
    }

    [Fact]
    [Trait("Case", "REQ-015")]
    public async Task A_carrier_that_throws_is_not_delivered_by_a_fault_and_its_text_is_kept_nowhere()
    {
        var phone = Unique.Phone();
        var text = $"Example text {Guid.NewGuid():N}";
        var logs = new CapturedLogs();
        await using var copy = app.CreateCopy(isTrial: false, new ExampleCarrier(new InvalidOperationException($"{phone} refused {text}")), logs: logs);
        var message = new MessageToSend(OperationsKit.NewKey(), phone, text, Tomorrow);
        var fault = new SendAnswer(SendState.NotDelivered, FailureKind.Fault);

        (await SendAsync(copy, null, message)).ShouldBe(fault);

        // Kept, so the same key says the same
        (await SendAsync(copy, null, message)).ShouldBe(fault);
        logs.All.ShouldContain(e => e.Message.Contains(nameof(InvalidOperationException)));
        foreach (var secret in new[] { phone, text })
        {
            (await new EveryTable(copy.ConnectionString).HoldingAsync(secret)).ShouldBeEmpty();
            logs.All.Where(e => e.Message.Contains(secret) || e.Exception?.Contains(secret) == true).ShouldBeEmpty();
        }
    }

    public static TheoryData<string, string> WrongKeys => new()
    {
        { null, "example" }, { "", "example" }, { " ", "example" }, { new string('m', 51), "example" },
        { "examples", null }, { "examples", "" }, { "examples", " " }, { "examples", new string('k', 201) },
    };

    [Theory]
    [Trait("Case", "REQ-016")]
    [MemberData(nameof(WrongKeys))]
    public async Task A_blank_or_too_long_module_or_key_throws(string module, string key)
    {
        var clinic = await Data.Clinic();
        var wrong = new RequestKey(module, key);

        await Should.ThrowAsync<Exception>(() => SendAsync(App.Factory, clinic.Id, new MessageToSend(wrong, "+201000000001", Text, Tomorrow)));
        await Should.ThrowAsync<Exception>(() => SendAsync(App.Factory, clinic.Id, new CodeToSend(wrong, "+201000000001", "482913", Tomorrow)));
        await Should.ThrowAsync<Exception>(() => App.Factory.InScopeAsync(clinic.Id, services =>
            services.Get<ITimedRequests>().AskAsync(new TimedRequest(wrong, ExampleWorks.Name, Tomorrow, Tomorrow.AddHours(1), "example"))));

        // Asked, withdrawn or erased with such a key: a fault of the caller too, never "nobody asked"
        foreach (var ask in new Func<IServiceProvider, Task>[]
                 {
                     services => services.Get<ISending>().GetAsync(wrong),
                     services => services.Get<ITimedRequests>().GetAsync(wrong),
                     services => services.Get<ITimedRequests>().CancelAsync(wrong),
                     services => services.Get<IErasing>().EraseTestPatientFilesAsync(new EraseTestPatientFiles(wrong, 7, [])),
                 })
            await Should.ThrowAsync<ArgumentException>(() => App.Factory.InScopeAsync(clinic.Id, ask));

        (await App.QueryDbAsync(db => db.SendRequests.IgnoreQueryFilters().CountAsync(r => r.ClinicId == clinic.Id))).ShouldBe(0);
        (await App.QueryDbAsync(db => db.TimedTasks.IgnoreQueryFilters().CountAsync(r => r.ClinicId == clinic.Id))).ShouldBe(0);
    }

    [Fact]
    [Trait("Case", "REQ-016")]
    public async Task The_longest_module_and_key_are_taken()
    {
        var clinic = await Data.Clinic();
        var longest = new RequestKey(new string('m', 50), new string('k', 200));

        (await SendAsync(App.Factory, clinic.Id, new MessageToSend(longest, "+201000000001", Text, Tomorrow))).State.ShouldBe(SendState.Sent);
        (await App.Factory.InScopeAsync(clinic.Id, services =>
            services.Get<ITimedRequests>().AskAsync(new TimedRequest(longest, ExampleWorks.Name, Tomorrow, Tomorrow.AddHours(1), "example"))))
            .State.ShouldBe(TimedState.WaitingForItsTime);
    }

    [Theory]
    [Trait("Case", "REQ-011")]
    [InlineData(1, SendState.Sent)]
    [InlineData(0, SendState.TooLate)]
    [InlineData(-1, SendState.TooLate)]
    public async Task A_message_goes_out_until_the_second_before_its_time_to_be_useful_ends(int secondsLeft, SendState expected)
    {
        var carrier = new ExampleCarrier();
        await using var copy = app.CreateCopy(isTrial: false, carrier);
        var usefulUntil = copy.Now().AddSeconds(secondsLeft);
        var message = new MessageToSend(OperationsKit.NewKey(), "+201000000001", Text, usefulUntil);

        (await SendAsync(copy, null, message)).State.ShouldBe(expected);
        (await SendAsync(copy, null, new CodeToSend(OperationsKit.NewKey(), "+201000000001", "482913", usefulUntil))).State.ShouldBe(expected);

        carrier.Carried.Count.ShouldBe(expected == SendState.Sent ? 2 : 0);
        (await RowsAsync(message.Key.Key)).ShouldHaveSingleItem().State.ShouldBe(expected == SendState.Sent ? "sent" : "tooLate");
    }

    [Fact]
    [Trait("Case", "REQ-012")]
    public async Task A_message_whose_carrier_never_tells_of_its_arrival_is_still_sent_a_day_later()
    {
        await using var copy = app.CreateCopy(isTrial: false, new ExampleCarrier());
        var message = new MessageToSend(OperationsKit.NewKey(), "+201000000001", Text, copy.Now().AddDays(2));
        (await SendAsync(copy, null, message)).ShouldBe(new SendAnswer(SendState.Sent));

        copy.Clock.Advance(TimeSpan.FromDays(1));

        (await SendAsync(copy, null, message)).ShouldBe(new SendAnswer(SendState.Sent));
        (await RowsAsync(message.Key.Key)).ShouldHaveSingleItem().State.ShouldBe("sent");
    }

    // ---- Inside a transaction ----

    private Task<Result> InACommandAsync(ClinicHubFactory copy, Func<IServiceProvider, Task<Result>> work) =>
        copy.InScopeAsync(null, services => services.Get<ISender>().Send(new ExampleCommand(work)));

    [Theory]
    [Trait("Case", "REQ-065")]
    [InlineData(true)]
    [InlineData(false)]
    public async Task Asked_in_a_command_a_message_waits_and_goes_out_after_the_commit_or_never(bool commits)
    {
        var carrier = new ExampleCarrier();
        await using var copy = app.CreateCopy(isTrial: false, carrier);
        var message = new MessageToSend(OperationsKit.NewKey(), "+201000000001", Text, Tomorrow);

        var result = await InACommandAsync(copy, async services =>
        {
            (await services.Get<ISending>().SendAsync(message)).ShouldBe(new SendAnswer(SendState.Waiting));
            carrier.Carried.ShouldBeEmpty("nothing is committed yet");
            return commits ? Result.Success() : CommonErrors.Conflict;
        });

        result.IsSuccess.ShouldBe(commits);
        carrier.Carried.ShouldBe(commits ? [(message.Phone, Text)] : []);
        (await RowsAsync(message.Key.Key)).Select(r => r.State).ShouldBe(commits ? ["sent"] : []);
    }

    [Theory]
    [Trait("Case", "REQ-065")]
    [InlineData(true)]
    [InlineData(false)]
    public async Task Asked_in_a_command_a_code_comes_back_for_the_screen_in_a_trial_copy_alone(bool isTrial)
    {
        await using var copy = app.CreateCopy(isTrial);
        var code = new CodeToSend(OperationsKit.NewKey(), "+201000000001", "482913", Tomorrow);

        (await InACommandAsync(copy, async services =>
        {
            (await services.Get<ISending>().SendAsync(code)).ShouldBe(new SendAnswer(SendState.Waiting, CodeForScreen: isTrial ? "482913" : null));
            return Result.Success();
        })).IsSuccess.ShouldBeTrue();

        (await RowsAsync(code.Key.Key)).ShouldHaveSingleItem().State.ShouldBe(isTrial ? "sent" : "notDelivered");
    }

    [Fact]
    [Trait("Case", "REQ-066")]
    public async Task The_same_key_twice_in_a_command_and_once_more_after_it_is_one_message()
    {
        var carrier = new ExampleCarrier();
        await using var copy = app.CreateCopy(carrier: carrier);
        var message = new MessageToSend(OperationsKit.NewKey(), "+201000000001", Text, Tomorrow);

        (await InACommandAsync(copy, async services =>
        {
            for (var i = 0; i < 2; i++) (await services.Get<ISending>().SendAsync(message)).ShouldBe(new SendAnswer(SendState.Waiting));
            return Result.Success();
        })).IsSuccess.ShouldBeTrue();
        (await SendAsync(copy, null, message)).ShouldBe(new SendAnswer(SendState.Sent));

        carrier.Carried.ShouldHaveSingleItem();
        (await RowsAsync(message.Key.Key)).ShouldHaveSingleItem();
    }
}
