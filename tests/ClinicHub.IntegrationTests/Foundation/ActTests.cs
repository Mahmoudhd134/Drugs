using System.Net;
using ClinicHub.Application.Common.Access;
using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Access.Contract;
using ClinicHub.IntegrationTests.Foundation.TestHost;
using ClinicHub.IntegrationTests.Harness.Assertions;
using ClinicHub.IntegrationTests.Harness.Builders;
using MediatR;
using Shouldly;

namespace ClinicHub.IntegrationTests.Foundation;

/// <summary>Acts checked before the command (foundation tech § Acts), over HTTP and from inside the application.</summary>
[Collection(FoundationCollection.Name)]
[Trait("Area", "access")]
public class ActTests(FoundationAppFixture app) : FoundationTest(app)
{
    private static readonly ActAnswer Yes = new(ActVerdict.Yes);
    private static readonly ActAnswer NoPermission = new(ActVerdict.No, ActRefusal.Permission);

    private static readonly Act Books = ExampleBook.Act;
    private static readonly Act WritesTheVisit = new() { Who = new ActWho.Holds(Permissions.Visits.Write), Feature = Feature.Base, Part = Part.DayList };

    private Task<ActAnswer> AskAsync(StaffHandle staff, Act act) => Host.AsAsync<IActCheck, ActAnswer>(Caller.Of(staff), check => check.CheckAsync(act));

    private Task<Result> SendAsync(StaffHandle staff, IRequest<Result> command) => Host.AsAsync<ISender, Result>(Caller.Of(staff), sender => sender.Send(command));

    [Fact]
    [Trait("Case", "ACT-047")]
    public async Task In_an_ordinary_clinic_an_act_is_not_released_whatever_a_role_row_says()
    {
        var clinic = await Data.Clinic();
        var role = await Data.Role(clinic).WithPermissions(Permissions.Drugs.List);
        await App.OutsideTheApp.ExecuteAsync("""INSERT INTO "RolePermissions" ("RoleId", "Permission") VALUES (@p0, @p1)""", role.Id, Permissions.Bookings.Edit);
        var holder = await Data.Staff(clinic).WithRoles(role.Id);

        foreach (var staff in new[] { clinic.Owner, holder })
            (await AskAsync(staff, Books)).ShouldBe(new ActAnswer(ActVerdict.No, ActRefusal.Release));
    }

    [Fact]
    [Trait("Case", "ACT-049")]
    public async Task The_ready_secretary_books_until_it_is_taken_from_the_role_and_never_writes_the_visit()
    {
        var trial = await Data.Clinic().Trial();
        var secretary = await Data.Staff(trial).WithRole("Secretary");

        (await AskAsync(secretary, Books)).ShouldBe(Yes);
        (await AskAsync(secretary, WritesTheVisit)).ShouldBe(NoPermission);

        await Data.UpdateRoleAsync(trial, trial.RoleId("Secretary"), "Secretary", Permissions.Bookings.DayList);
        (await AskAsync(secretary, Books)).ShouldBe(NoPermission);
        (await AskAsync(secretary, WritesTheVisit)).ShouldBe(NoPermission);
    }

    [Theory]
    [Trait("Case", "ACT-050")]
    [InlineData("clinicSuspended")]
    [InlineData("noAccess")]
    [InlineData("notReleased")]
    [InlineData("forbidden")]
    public async Task A_command_not_allowed_is_not_run_and_answers_403_with_its_reason(string code)
    {
        var clinic = code == "notReleased" ? await Data.Clinic() : await Data.Clinic().Trial();
        var staff = code == "notReleased" ? clinic.Owner
            : await StaffHoldingAsync(clinic, code == "forbidden" ? Permissions.Bookings.DayList : Permissions.Bookings.Edit);
        var client = await Login.StaffAsync(staff);
        if (code == "clinicSuspended") await Data.SuspendClinicAsync(clinic);
        if (code == "noAccess") await Data.DeactivateStaffAsync(staff);

        await (await client.PostAsync(ExampleBookingController.Path, new { note = "over HTTP" })).ShouldBeProblemAsync(HttpStatusCode.Forbidden, code);
        (await SendAsync(staff, new ExampleBook("in the application"))).ShouldBeRefused(HttpStatusCode.Forbidden, code);
        (await SendAsync(staff, new ExampleBookFromInside("from another command"))).ShouldBeRefused(HttpStatusCode.Forbidden, code);
        (await Host.EntriesAsync(clinic.Id)).ShouldBeEmpty();
    }

    [Fact]
    [Trait("Case", "ACT-050")]
    public async Task A_command_allowed_is_run_in_each_of_these_ways()
    {
        var trial = await Data.Clinic().Trial();
        var staff = await StaffHoldingAsync(trial, Permissions.Bookings.Edit);

        await (await (await Login.StaffAsync(staff)).PostAsync(ExampleBookingController.Path, new { note = "over HTTP" })).ShouldBeAsync(HttpStatusCode.NoContent);
        (await SendAsync(staff, new ExampleBook("in the application"))).ShouldSucceed();
        (await SendAsync(staff, new ExampleBookFromInside("from another command"))).ShouldSucceed();

        (await Host.EntriesAsync(trial.Id)).Select(e => e.Subject).ShouldBe(["over HTTP", "in the application", "from another command"]);
    }

    [Fact]
    [Trait("Case", "ACT-051")]
    public async Task The_refusal_comes_before_the_validation_errors()
    {
        var trial = await Data.Clinic().Trial();
        var invalid = new ExampleBook("");

        (await SendAsync(await StaffHoldingAsync(trial, Permissions.Bookings.DayList), invalid)).ShouldBeRefused(HttpStatusCode.Forbidden, "forbidden");
        (await SendAsync(await StaffHoldingAsync(trial, Permissions.Bookings.Edit), invalid)).ShouldBeRefused(HttpStatusCode.BadRequest, "invalidRequest");
    }
}
