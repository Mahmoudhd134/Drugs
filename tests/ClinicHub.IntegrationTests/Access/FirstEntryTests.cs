using ClinicHub.Application.Features.Access.Contract;
using ClinicHub.IntegrationTests.Foundation;
using ClinicHub.IntegrationTests.Foundation.TestHost;
using ClinicHub.IntegrationTests.Harness.Assertions;
using ClinicHub.IntegrationTests.Harness.Builders;
using ClinicHub.IntegrationTests.Harness.Clients;
using ClinicHub.IntegrationTests.Harness.Hosting;
using Microsoft.EntityFrameworkCore;
using Shouldly;

namespace ClinicHub.IntegrationTests.Access;

/// <summary>When a staff member first entered their clinic (<see cref="IStaffEntries"/>): kept in every clinic, shown nowhere.</summary>
[Collection(FoundationCollection.Name)]
[Trait("Area", "access")]
public class FirstEntryTests(FoundationAppFixture app) : FoundationTest(app)
{
    private DateTime Now => Clock.GetUtcNow().UtcDateTime;

    private Task<DateTime?> FirstAsync(StaffHandle staff) => FirstAsync(staff, staff);

    /// <summary>Asked by <paramref name="asks"/>, in their clinic.</summary>
    private Task<DateTime?> FirstAsync(StaffHandle staff, StaffHandle asks) =>
        Host.AsAsync<IStaffEntries, DateTime?>(Caller.Of(asks), entries => entries.FirstAsync(staff.Id));

    private Task<DateTime> UpdatedAtAsync(StaffHandle staff) =>
        App.QueryDbAsync(db => db.Staff.IgnoreQueryFilters().Where(s => s.Id == staff.Id).Select(s => s.UpdatedAt).SingleAsync());

    private ClinicBuilder Clinic(bool isTrial) => isTrial ? Data.Clinic().Trial() : Data.Clinic();

    [Theory]
    [Trait("Case", "STF-014")]
    [InlineData(true)]
    [InlineData(false)]
    public async Task The_first_login_is_kept_and_a_later_one_changes_nothing(bool isTrial)
    {
        var staff = await Data.Staff(await Clinic(isTrial));
        var edited = await UpdatedAtAsync(staff);
        Clock.Advance(TimeSpan.FromMinutes(10));
        var first = Now;

        await Login.StaffAsync(staff);
        (await FirstAsync(staff)).ShouldBe(first);

        Clock.Advance(TimeSpan.FromHours(3));
        await Login.StaffAsync(staff);
        (await FirstAsync(staff)).ShouldBe(first);
        (await UpdatedAtAsync(staff)).ShouldBe(edited, "nobody edited them");
    }

    [Theory]
    [Trait("Case", "STF-014")]
    [Trait("Case", "STF-015")]
    [InlineData(true)]
    [InlineData(false)]
    public async Task Switching_into_a_clinic_is_its_first_entry_and_not_the_other_clinics(bool isTrial)
    {
        var here = await Data.Staff(await Clinic(isTrial));
        var there = await Data.Staff(await Clinic(isTrial)).WithPhone(here.Phone);
        // Two places to choose from: signed in, and in neither yet
        var person = await Login.AsAsync(here.Phone);
        person.Auth.Context.ShouldBeNull();
        (await FirstAsync(here)).ShouldBeNull();

        var first = Now;
        await person.EnterClinicAsync(here.ClinicId);
        (await FirstAsync(here)).ShouldBe(first);
        (await FirstAsync(there)).ShouldBeNull("they entered another clinic");

        Clock.Advance(TimeSpan.FromMinutes(5));
        var second = Now;
        await person.EnterClinicAsync(there.ClinicId);
        (await FirstAsync(there)).ShouldBe(second);

        Clock.Advance(TimeSpan.FromMinutes(5));
        await person.EnterClinicAsync(here.ClinicId);
        (await FirstAsync(here)).ShouldBe(first);
    }

    // ---- Once it is kept ----

    /// <summary>An app that logs every statement it sends to the database.</summary>
    private ClinicHubFactory AppThatLogsItsStatements(CapturedLogs logs) =>
        App.CreateVariant(new Dictionary<string, string> { [$"Logging:LogLevel:{Statements}"] = "Information" }, logs.Register);

    private const string Statements = "Microsoft.EntityFrameworkCore.Database.Command";

    /// <summary>The changes of "Staff" that <paramref name="entry"/> sends.</summary>
    private static async Task<List<string>> ChangesOfStaffAsync(CapturedLogs logs, Func<Task> entry)
    {
        logs.Clear();
        await entry();
        var statements = logs.All.Where(e => e.Category == Statements).Select(e => e.Message).ToList();
        statements.ShouldNotBeEmpty("they are logged");
        return statements.Where(s => s.Contains("UPDATE \"Staff\"")).ToList();
    }

    [Theory]
    [Trait("Case", "STF-024")]
    [InlineData(true)]
    [InlineData(false)]
    public async Task Once_the_first_entry_is_kept_no_login_and_no_refresh_writes_to_the_staff(bool isTrial)
    {
        var logs = new CapturedLogs();
        await using var variant = AppThatLogsItsStatements(logs);
        var staff = await Data.Staff(await Clinic(isTrial));
        ApiClient person = null;

        (await ChangesOfStaffAsync(logs, async () => person = await Login.On(variant).StaffAsync(staff))).ShouldHaveSingleItem("the first one writes the moment");

        foreach (var time in new[] { "second", "third" })
        {
            (await ChangesOfStaffAsync(logs, async () => await (await person.RefreshAsync()).ShouldBeOkAsync())).ShouldBeEmpty($"{time} token by a refresh");
            (await ChangesOfStaffAsync(logs, async () => person = await Login.On(variant).StaffAsync(staff))).ShouldBeEmpty($"{time} login");
        }
    }

    [Theory]
    [Trait("Case", "STF-024")]
    [InlineData(true)]
    [InlineData(false)]
    public async Task Once_the_first_entry_is_kept_no_switch_writes_to_the_staff(bool isTrial)
    {
        var logs = new CapturedLogs();
        await using var variant = AppThatLogsItsStatements(logs);
        var here = await Data.Staff(await Clinic(isTrial));
        var there = await Data.Staff(await Clinic(isTrial)).WithPhone(here.Phone);
        var person = await Login.On(variant).AsAsync(here.Phone);

        foreach (var clinicId in new[] { here.ClinicId, there.ClinicId })
            (await ChangesOfStaffAsync(logs, () => person.EnterClinicAsync(clinicId))).ShouldHaveSingleItem("the first entry of each clinic");

        foreach (var clinicId in new[] { here.ClinicId, there.ClinicId })
            (await ChangesOfStaffAsync(logs, () => person.EnterClinicAsync(clinicId))).ShouldBeEmpty();
    }

    [Theory]
    [Trait("Case", "STF-014")]
    [InlineData(true)]
    [InlineData(false)]
    public async Task The_answers_of_a_first_and_a_later_entry_have_the_members_of_before(bool isTrial)
    {
        var staff = await Data.Staff(await Clinic(isTrial));
        string[] context = ["type", "clinicId", "clinicName", "isTemplate", "roles", .. isTrial ? ["isTrial"] : Array.Empty<string>()];

        foreach (var when in new[] { "first", "later" })
        {
            var client = App.CreateClient();
            var answer = await Login.TryAsync(client, staff.Phone);
            await answer.ShouldBeOkAsync();
            var login = (await answer.ReadNodeAsync()).AsObject();
            login.Select(p => p.Key).ShouldBe(["accessToken", "expiresAt", "context", "contexts"], ignoreOrder: true, when);
            login["context"]!.AsObject().Select(p => p.Key).ShouldBe(context, ignoreOrder: true, when);

            var me = await client.MeNodeAsync();
            me.Select(p => p.Key).ShouldBe(["user", "context", "staff", "permissions"], ignoreOrder: true, when);
            me["staff"]!.AsObject().Select(p => p.Key).ShouldBe(["id", "fullName"], ignoreOrder: true, when);
        }
    }

    [Theory]
    [Trait("Case", "STF-015")]
    [InlineData(true)]
    [InlineData(false)]
    public async Task A_new_member_has_not_entered_whoever_else_did(bool isTrial)
    {
        var clinic = await Clinic(isTrial);
        var staff = await Data.Staff(clinic);
        await Login.OwnerAsync(clinic);

        (await FirstAsync(clinic.Owner)).ShouldNotBeNull();
        (await FirstAsync(staff, asks: clinic.Owner)).ShouldBeNull();

        await Login.StaffAsync(staff);
        (await FirstAsync(staff, asks: clinic.Owner)).ShouldNotBeNull();
        (await FirstAsync(staff, asks: (await Clinic(isTrial)).Owner)).ShouldBeNull("they are no staff member of the clinic that asks");
    }

    [Fact]
    [Trait("Case", "STF-017")]
    public async Task Two_first_entries_at_the_same_moment_both_work_and_one_moment_is_kept()
    {
        var here = await Data.Staff(await Data.Clinic().Trial());
        await Data.Staff(await Data.Clinic().Trial()).WithPhone(here.Phone);
        // Only a phone's latest code counts, so two browsers can't use a code at once: signed in one by one, they enter together
        var browsers = new[] { await Login.AsAsync(here.Phone), await Login.AsAsync(here.Phone) };
        var first = Now;

        var answers = await Host.AtTheSameMomentAsync(browsers.Select(b => (Func<Task<HttpResponseMessage>>)(() => b.SwitchContextAsync("clinic", here.ClinicId))), "Staff");

        foreach (var answer in answers) await answer.ShouldBeOkAsync();
        (await FirstAsync(here)).ShouldBe(first);
        Clock.Advance(TimeSpan.FromMinutes(5));
        await browsers[0].EnterClinicAsync(here.ClinicId);
        (await FirstAsync(here)).ShouldBe(first);
    }
}
