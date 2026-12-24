using System.Net;
using ClinicHub.Application.Common.Access;
using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Foundation.Contract;
using ClinicHub.Domain.Foundation;
using ClinicHub.IntegrationTests.Foundation.TestHost;
using ClinicHub.IntegrationTests.Harness.Assertions;
using MediatR;
using Microsoft.Extensions.DependencyInjection;
using Shouldly;

namespace ClinicHub.IntegrationTests.Foundation;

/// <summary><see cref="IApprovals"/> (foundation tech § Mechanisms): one request waits for a subject, and an approval says what was asked.</summary>
[Collection(FoundationCollection.Name)]
[Trait("Area", "access")]
public class ApprovalsTests(FoundationAppFixture app) : FoundationTest(app)
{
    private static ApprovalRequest To(string price) => ExampleChangePriceHandler.Approval("service:8", price);

    private async Task<Approval> AskAsync(Caller caller, ApprovalRequest request) =>
        (await Host.AsAsync<IApprovals, Result<Approval>>(caller, approvals => approvals.AskAsync(request))).ShouldSucceed();

    private async Task<Approval> GetAsync(Caller caller, long id) =>
        (await Host.AsAsync<IApprovals, Result<Approval>>(caller, approvals => approvals.GetAsync(id))).ShouldSucceed();

    private async Task<Approval> LastAsync(Caller caller) =>
        (await Host.AsAsync<IApprovals, Result<Approval>>(caller, approvals => approvals.GetLastAsync(To("350").Subject))).ShouldSucceed();

    private async Task<Approval> WithdrawAsync(Caller caller, long id) =>
        (await Host.AsAsync<IApprovals, Result<Approval>>(caller, approvals => approvals.WithdrawAsync(id))).ShouldSucceed();

    private List<(ApprovalEnded Ended, ApprovalState State)> Heard(params long[] ids) => App.Factory.Services.GetRequiredService<ExampleEndedApprovals>().Of(ids);

    private DateTime Now => Clock.GetUtcNow().UtcDateTime;

    [Theory]
    [Trait("Case", "ANS-038")]
    [InlineData(false)]
    [InlineData(true)]
    public async Task A_request_is_read_whole(bool approversByName)
    {
        var trial = await Data.Clinic().Trial();
        var asker = await Data.Staff(trial).WithRole("Owner");
        var request = approversByName ? To("250") with { Permission = null, StaffIds = [trial.Owner.Id, asker.Id] } : To("250");

        var asked = await AskAsync(Caller.Of(asker), request);
        var askedAt = Now;
        Clock.Advance(TimeSpan.FromMinutes(5));

        foreach (var read in new[] { await GetAsync(Caller.Of(trial.Owner), asked.Id), await LastAsync(Caller.Of(trial.Owner)) })
        {
            (read.Id, read.State, read.AskedBy, read.AskedAt, read.EndedBy, read.EndedAt).ShouldBe((asked.Id, ApprovalState.Waiting, asker.Id, askedAt, null, null));
            (read.Request.Subject, read.Request.From, read.Request.To, read.Request.Reason).ShouldBe((request.Subject, "300", "250", request.Reason));
            (read.Request.What.Key, read.Request.UntilThen.Key).ShouldBe((request.What.Key, request.UntilThen.Key));
            read.Request.Permission.ShouldBe(request.Permission);
            (read.Request.StaffIds ?? []).ShouldBe(request.StaffIds ?? []);
        }
    }

    [Fact]
    [Trait("Case", "ANS-039")]
    public async Task Asked_with_other_values_the_one_that_waits_is_withdrawn_and_a_new_one_waits()
    {
        var trial = await Data.Clinic().Trial();
        var owner = Caller.Of(trial.Owner);
        var first = await AskAsync(owner, To("250"));
        Clock.Advance(TimeSpan.FromMinutes(1));

        (await AskAsync(owner, To("250"))).Id.ShouldBe(first.Id, "exactly the same is the same one");
        var second = await AskAsync(owner, To("50"));

        second.Id.ShouldNotBe(first.Id);
        var (read, last) = (await GetAsync(owner, first.Id), await LastAsync(owner));
        (read.State, read.Request.To, read.EndedBy, read.EndedAt).ShouldBe((ApprovalState.Withdrawn, "250", trial.Owner.Id, Now));
        (last.Id, last.State, last.Request.To).ShouldBe((second.Id, ApprovalState.Waiting, "50"));
        (await Host.EntriesAsync(trial.Id)).Count.ShouldBe(2);
    }

    [Fact]
    [Trait("Case", "ANS-039")]
    public async Task Another_reason_or_another_approver_is_another_request()
    {
        var trial = await Data.Clinic().Trial();
        var owner = Caller.Of(trial.Owner);
        var ids = new List<long>();

        foreach (var request in new[] { To("250"), To("250") with { Reason = "A mistake" }, To("250") with { Permission = Permissions.Clinic.Details }, To("250") with { UntilThen = new Sentence("example.other") } })
            ids.Add((await AskAsync(owner, request)).Id);

        ids.Distinct().Count().ShouldBe(4);
        foreach (var id in ids.SkipLast(1)) (await GetAsync(owner, id)).State.ShouldBe(ApprovalState.Withdrawn);
        (await GetAsync(owner, ids[^1])).State.ShouldBe(ApprovalState.Waiting);
    }

    [Theory]
    [Trait("Case", "ANS-040")]
    [InlineData(false)]
    [InlineData(true)]
    public async Task Of_two_that_ask_other_values_at_the_same_moment_one_waits_and_both_are_answered(bool oneWaitsAlready)
    {
        var trial = await Data.Clinic().Trial();
        var (amal, badr) = (Caller.Of(trial.Owner), Caller.Of(await Data.Staff(trial).WithRole("Owner")));
        if (oneWaitsAlready) await AskAsync(amal, To("290"));

        var asked = await Host.AtTheSameMomentAsync<Approval>([() => AskAsync(amal, To("250")), () => AskAsync(badr, To("50"))]);

        asked.Select(a => a.Request.To).ShouldBe(["250", "50"]);
        var states = (await Host.EntriesAsync(trial.Id)).Select(e => e.State).ToList();
        states.Count(s => s == FoundationApprovalState.Waiting).ShouldBe(1, string.Join(", ", states));
        states.Count.ShouldBe(oneWaitsAlready ? 3 : 2);
        asked.Select(a => a.Id).ShouldContain((await LastAsync(amal)).Id, "the one that waits is one of theirs");
    }

    [Fact]
    [Trait("Case", "ANS-040")]
    public async Task Of_two_that_ask_the_same_at_the_same_moment_there_is_one_request()
    {
        var trial = await Data.Clinic().Trial();
        var (amal, badr) = (Caller.Of(trial.Owner), Caller.Of(await Data.Staff(trial).WithRole("Owner")));

        var asked = await Host.AtTheSameMomentAsync<Approval>([() => AskAsync(amal, To("250")), () => AskAsync(badr, To("250"))]);

        asked[0].Id.ShouldBe(asked[1].Id);
        (await Host.EntriesAsync(trial.Id)).ShouldHaveSingleItem().State.ShouldBe(FoundationApprovalState.Waiting);
    }

    [Fact]
    [Trait("Case", "ANS-041")]
    public async Task Withdrawn_it_stays_so_with_who_and_when_and_another_may_be_asked()
    {
        var trial = await Data.Clinic().Trial();
        var owner = Caller.Of(trial.Owner);
        var first = await AskAsync(owner, To("250"));
        Clock.Advance(TimeSpan.FromMinutes(1));
        var at = Now;

        var withdrawn = await WithdrawAsync(owner, first.Id);
        (withdrawn.State, withdrawn.EndedBy, withdrawn.EndedAt).ShouldBe((ApprovalState.Withdrawn, trial.Owner.Id, at));

        Clock.Advance(TimeSpan.FromMinutes(1));
        var again = await WithdrawAsync(Caller.Of(await Data.Staff(trial).WithRole("Owner")), first.Id);
        (again.State, again.EndedBy, again.EndedAt).ShouldBe((ApprovalState.Withdrawn, trial.Owner.Id, at), "as it was");
        (await WithdrawAsync(owner, first.Id + 1_000_000)).ShouldBeNull();
        (await GetAsync(owner, first.Id + 1_000_000)).ShouldBeNull();

        (await AskAsync(owner, To("250"))).Id.ShouldNotBe(first.Id, "one that ended is never the one that waits");
    }

    [Fact]
    [Trait("Case", "ANS-013")]
    [Trait("Case", "ANS-036")]
    public async Task Another_clinic_and_another_module_have_requests_of_their_own()
    {
        var (first, second) = (await Data.Clinic().Trial(), await Data.Clinic().Trial());
        var (owner, other) = (Caller.Of(first.Owner), Caller.Of(second.Owner));
        var asked = await AskAsync(owner, To("250"));
        var ofPrintouts = await AskAsync(owner, To("50") with { Subject = new Subject("printouts", "service:8") });

        (await GetAsync(other, asked.Id)).ShouldBeNull();
        (await WithdrawAsync(other, asked.Id)).ShouldBeNull();
        (await WithdrawAsync(owner, ofPrintouts.Id)).State.ShouldBe(ApprovalState.Withdrawn);

        (await GetAsync(owner, asked.Id)).State.ShouldBe(ApprovalState.Waiting);
        (await LastAsync(owner)).Id.ShouldBe(asked.Id);
    }

    [Fact]
    [Trait("Case", "ANS-042")]
    public async Task The_module_hears_once_that_a_request_ended_and_finds_it_so()
    {
        var owner = Caller.Of((await Data.Clinic().Trial()).Owner);
        var replaced = await AskAsync(owner, To("250"));
        var withdrawn = await AskAsync(owner, To("50"));
        await WithdrawAsync(owner, withdrawn.Id);
        await WithdrawAsync(owner, withdrawn.Id);

        Heard(replaced.Id, withdrawn.Id).ShouldBe(
            [(new ApprovalEnded(replaced.Id, To("50").Subject), ApprovalState.Withdrawn), (new ApprovalEnded(withdrawn.Id, To("50").Subject), ApprovalState.Withdrawn)]);
    }

    [Theory]
    [Trait("Case", "ANS-042")]
    [InlineData(true)]
    [InlineData(false)]
    public async Task The_module_hears_it_after_the_commit_and_never_of_what_was_rolled_back(bool commits)
    {
        var owner = Caller.Of((await Data.Clinic().Trial()).Owner);
        var asked = await AskAsync(owner, To("250"));

        var result = await Host.AsAsync<ISender, Result>(owner, sender => sender.Send(new ExampleRun(async services =>
        {
            (await services.GetRequiredService<IApprovals>().WithdrawAsync(asked.Id)).ShouldSucceed();
            Heard(asked.Id).ShouldBeEmpty("nothing is committed yet");
            return commits ? Result.Success() : CommonErrors.Conflict;
        })));

        if (!commits) result.ShouldBeRefused(HttpStatusCode.Conflict, "conflict");
        Heard(asked.Id).Count.ShouldBe(commits ? 1 : 0);
        (await GetAsync(owner, asked.Id)).State.ShouldBe(commits ? ApprovalState.Withdrawn : ApprovalState.Waiting);
    }

    [Fact]
    [Trait("Case", "ANS-043")]
    public async Task A_request_for_a_key_nobody_registered_or_for_nobody_throws_and_is_not_saved()
    {
        var trial = await Data.Clinic().Trial();
        var owner = Caller.Of(trial.Owner);

        (await Should.ThrowAsync<Exception>(() => AskAsync(owner, To("250") with { Permission = "clinic.servicePrice" }))).Message.ShouldContain("clinic.servicePrice");
        await Should.ThrowAsync<Exception>(() => AskAsync(owner, To("250") with { Permission = null }));

        (await Host.EntriesAsync(trial.Id)).ShouldBeEmpty();
    }
}
