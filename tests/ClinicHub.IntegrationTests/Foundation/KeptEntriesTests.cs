using System.Net;
using ClinicHub.Application.Common.Abstractions;
using ClinicHub.Application.Common.Access;
using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Foundation.Contract;
using ClinicHub.Domain.Foundation;
using ClinicHub.IntegrationTests.Foundation.TestHost;
using ClinicHub.IntegrationTests.Harness.Assertions;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Shouldly;

namespace ClinicHub.IntegrationTests.Foundation;

/// <summary>
/// What is kept and shown nowhere: the change history, access lines, what waits for a person, approvals (foundation tech
/// § Mechanisms and their temporary answers, § Data model).
/// </summary>
[Collection(FoundationCollection.Name)]
[Trait("Area", "access")]
public class KeptEntriesTests(FoundationAppFixture app) : FoundationTest(app)
{
    private static readonly string[] FourKinds =
        [FoundationEntryKind.Access, FoundationEntryKind.Approval, FoundationEntryKind.Change, FoundationEntryKind.Waiting];

    private Task<Result> ChangeAsync(Caller caller, string subject, ExampleEnd end = ExampleEnd.Succeed) =>
        Host.AsAsync<ISender, Result>(caller, sender => sender.Send(new ExampleChangePrice(subject, end)));

    private static Subject Of(string id) => ExampleChangePriceHandler.Of(id);

    /// <summary>The last approval asked about it; null = none.</summary>
    private async Task<Approval> LastAsync(Caller caller, string id) =>
        (await Host.AsAsync<IApprovals, Result<Approval>>(caller, approvals => approvals.GetLastAsync(Of(id)))).ShouldSucceed();

    private Task<Result> SettleAsync(Caller caller, string subject) =>
        Host.AsAsync<IWaitingForYou, Result>(caller, waiting => waiting.SettleAsync(Of(subject)));

    [Fact]
    [Trait("Case", "ANS-011")]
    public async Task Each_of_the_four_is_saved_with_its_clinic_person_time_and_kind()
    {
        var trial = await Data.Clinic().Trial();
        var staff = await Data.Staff(trial).WithRole("Owner");
        Clock.Advance(TimeSpan.FromMinutes(5));

        (await ChangeAsync(Caller.Of(staff), "service:8")).ShouldSucceed();

        var entries = await Host.EntriesAsync(trial.Id);
        entries.Select(e => e.Kind).ShouldBe([.. FourKinds, ExampleModules.Kind], ignoreOrder: true);
        foreach (var entry in entries.Where(e => e.Kind != ExampleModules.Kind))
            (entry.StaffId, entry.At, entry.Number).ShouldBe((staff.Id, Clock.GetUtcNow().UtcDateTime, null), entry.Kind);
    }

    [Theory]
    [Trait("Case", "ANS-012")]
    [InlineData(ExampleEnd.Fail)]
    [InlineData(ExampleEnd.Throw)]
    public async Task When_what_caused_them_is_rolled_back_none_is_left(ExampleEnd end)
    {
        var trial = await Data.Clinic().Trial();
        var owner = Caller.Of(trial.Owner);

        if (end == ExampleEnd.Fail) (await ChangeAsync(owner, "service:8", end)).ShouldBeRefused(HttpStatusCode.Conflict, "conflict");
        else (await Should.ThrowAsync<InvalidOperationException>(() => ChangeAsync(owner, "service:8", end))).Message.ShouldBe("The example command throws.");

        (await Host.EntriesAsync(trial.Id)).ShouldBeEmpty();
    }

    [Fact]
    [Trait("Case", "ANS-013")]
    public async Task One_clinic_never_reads_or_settles_what_another_kept()
    {
        var (first, second) = (await Data.Clinic().Trial(), await Data.Clinic().Trial());
        (await ChangeAsync(Caller.Of(first.Owner), "service:8")).ShouldSucceed();
        var kept = await RowsAsync(first.Id);
        var other = Caller.Of(second.Owner);

        (await LastAsync(other, "service:8")).ShouldBeNull("nobody asked in this clinic");
        (await SettleAsync(other, "service:8")).ShouldSucceed();
        (await Host.AsAsync<IAppDbContext, int>(other, db => db.FoundationEntries.CountAsync())).ShouldBe(0);

        // The same subject in both: each its own
        (await ChangeAsync(other, "service:8")).ShouldSucceed();
        (await LastAsync(other, "service:8")).State.ShouldBe(ApprovalState.Waiting);
        (await RowsAsync(first.Id)).ShouldBe(kept);
        (await Host.EntriesAsync(second.Id)).Count.ShouldBe(5);
    }

    private async Task<List<string>> RowsAsync(int clinicId) =>
        (await Host.EntriesAsync(clinicId)).Select(e => $"{e.Id} {e.Kind} {e.StaffId} {e.At:O} {e.Subject} {e.Number} {e.State} {e.EndedBy} {e.EndedAt:O} {e.Data}").ToList();

    [Fact]
    [Trait("Case", "ANS-014")]
    public async Task A_patients_data_is_not_opened_when_its_access_line_cannot_be_saved()
    {
        var trial = await Data.Clinic().Trial();
        var staff = Caller.Of(await StaffHoldingAsync(trial, Permissions.Patients.List));
        Task<Result<string>> OpenAsync() => Host.AsAsync<ISender, Result<string>>(staff, sender => sender.Send(new ExampleOpenFile(1)));

        (await OpenAsync()).ShouldSucceed().ShouldBe(ExampleOpenFile.Contents);
        (await Host.EntriesAsync(trial.Id)).ShouldHaveSingleItem("saved by the time it opens").Kind.ShouldBe(FoundationEntryKind.Access);

        // The database itself refuses the next line
        await App.OutsideTheApp.ExecuteAsync("""ALTER TABLE "FoundationEntries" ADD CONSTRAINT "CK_Example_NoAccess" CHECK ("Kind" <> 'access') NOT VALID""");
        try
        {
            string opened = null;
            try
            {
                var result = await OpenAsync();
                if (result.IsSuccess) opened = result.Data;
            }
            catch (DbUpdateException)
            {
                // Refused by the exception: as good as by an error
            }
            opened.ShouldBeNull();
        }
        finally
        {
            await App.OutsideTheApp.ExecuteAsync("""ALTER TABLE "FoundationEntries" DROP CONSTRAINT "CK_Example_NoAccess" """);
        }
    }

    [Fact]
    [Trait("Case", "ANS-015")]
    public async Task An_approval_waits_and_stays_so()
    {
        var owner = Caller.Of((await Data.Clinic().Trial()).Owner);

        (await Host.AsAsync<IApprovals, Result<Approval>>(owner, approvals => approvals.AskAsync(ExampleChangePriceHandler.Approval("service:8"))))
            .ShouldSucceed().State.ShouldBe(ApprovalState.Waiting);

        Clock.Advance(TimeSpan.FromDays(30));
        (await LastAsync(owner, "service:8")).State.ShouldBe(ApprovalState.Waiting);
    }

    [Fact]
    [Trait("Case", "ANS-024")]
    public async Task A_subject_nobody_asked_an_approval_for_has_none_and_that_is_no_error()
    {
        var owner = Caller.Of((await Data.Clinic().Trial()).Owner);
        (await ChangeAsync(owner, "service:8")).ShouldSucceed();

        (await LastAsync(owner, "service:9")).ShouldBeNull();
    }

    [Fact]
    [Trait("Case", "ANS-025")]
    [Trait("Case", "ANS-037")]
    public async Task What_is_dealt_with_stays_and_is_marked_once()
    {
        var trial = await Data.Clinic().Trial();
        var owner = Caller.Of(trial.Owner);
        foreach (var subject in new[] { "service:8", "service:9" }) (await ChangeAsync(owner, subject)).ShouldSucceed();
        var before = await RowsAsync(trial.Id);
        var settled = (await Host.EntriesAsync(trial.Id)).Single(e => e is { Kind: FoundationEntryKind.Waiting, Subject: "examples:service:8" }).Id;

        Clock.Advance(TimeSpan.FromMinutes(1));
        (await SettleAsync(owner, "service:8")).ShouldSucceed();

        var after = await RowsAsync(trial.Id);
        after.Count.ShouldBe(before.Count, "it stays");
        after.Except(before).ShouldHaveSingleItem("only it is marked").ShouldStartWith($"{settled} {FoundationEntryKind.Settled} ");

        var row = (await Host.EntriesAsync(trial.Id)).Single(e => e.Id == settled);
        (row.EndedBy, row.EndedAt).ShouldBe((trial.Owner.Id, Clock.GetUtcNow().UtcDateTime), "who dealt with it, and when");

        // Already dealt with, by someone else now, or never there
        Clock.Advance(TimeSpan.FromMinutes(1));
        owner = Caller.Of(await Data.Staff(trial).WithRole("Owner"));
        foreach (var subject in new[] { "service:8", "service:10" }) (await SettleAsync(owner, subject)).ShouldSucceed();
        (await RowsAsync(trial.Id)).ShouldBe(after);
    }

    [Fact]
    [Trait("Case", "ANS-030")]
    public async Task Added_again_an_entry_takes_the_place_of_one_that_waits_and_not_of_one_dealt_with()
    {
        var trial = await Data.Clinic().Trial();
        var owner = Caller.Of(trial.Owner);
        Task<Result> AddAsync(bool isUrgent) => Host.AsAsync<IWaitingForYou, Result>(owner,
            waiting => waiting.AddAsync(ExampleChangePriceHandler.Waiting("service:8") with { IsUrgent = isUrgent }));
        async Task<List<string>> KindsAsync() => (await Host.EntriesAsync(trial.Id)).Select(e => e.Kind).ToList();

        (await AddAsync(isUrgent: false)).ShouldSucceed();
        var first = (await Host.EntriesAsync(trial.Id)).ShouldHaveSingleItem().Data;
        (await AddAsync(isUrgent: true)).ShouldSucceed();
        (await Host.EntriesAsync(trial.Id)).ShouldHaveSingleItem("once per subject").Data.ShouldNotBe(first, "the newer one");

        (await SettleAsync(owner, "service:8")).ShouldSucceed();
        (await AddAsync(isUrgent: false)).ShouldSucceed();
        (await KindsAsync()).ShouldBe([FoundationEntryKind.Settled, FoundationEntryKind.Waiting], ignoreOrder: true);
    }
}
