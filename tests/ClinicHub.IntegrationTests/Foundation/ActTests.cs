using System.Net;
using ClinicHub.Application.Common.Abstractions;
using ClinicHub.Application.Common.Access;
using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Access.Contract;
using ClinicHub.Application.Features.Foundation.Contract;
using ClinicHub.Infrastructure.Database;
using ClinicHub.IntegrationTests.Foundation.TestHost;
using ClinicHub.IntegrationTests.Harness.Assertions;
using ClinicHub.IntegrationTests.Harness.Builders;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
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

    // ---- What a running act must keep to ----

    private static int? LimitOf(IServiceProvider services) => services.GetRequiredService<IRunningAct>().LimitedTo();

    private static async Task<Result> LogAsync(IServiceProvider services) =>
        await services.GetRequiredService<IAccessLog>().AddAsync(new PatientAccess(1, PatientPart.Of(ExamplePart.File), PatientAccessKind.Opened));

    [Fact]
    [Trait("Case", "ACT-058")]
    public async Task A_limited_act_is_told_whose_things_it_is_limited_to()
    {
        var trial = await Data.Clinic().Trial();
        var doctor = await StaffHoldingAsync(trial, Permissions.Visits.Read);
        var chief = await StaffHoldingAsync(trial, Permissions.Visits.Read, Permissions.Visits.AllDoctors);

        foreach (var (staff, limit) in new[] { (doctor, (int?)doctor.Id), (chief, null), (trial.Owner, null) })
        {
            int? told = -1;
            (await SendAsync(staff, new ExampleLimited(services =>
            {
                told = LimitOf(services);
                return ExampleModules.SaveRowAsync(services, $"of {staff.Id}");
            }))).ShouldSucceed();
            told.ShouldBe(limit);
            (await Host.AsAsync<ISender, Result<string>>(Caller.Of(staff), sender => sender.Send(new ExampleLimitedQuery(services => $"{LimitOf(services)}"))))
                .ShouldSucceed().ShouldBe($"{limit}");
        }
        (await Host.EntriesAsync(trial.Id)).Count.ShouldBe(3);
    }

    [Fact]
    [Trait("Case", "ACT-059")]
    public async Task A_limited_act_that_never_asked_for_its_limit_fails_saves_nothing_and_is_named()
    {
        var trial = await Data.Clinic().Trial();
        var doctor = await StaffHoldingAsync(trial, Permissions.Visits.Read);
        Host.Logs.Clear();

        var client = await Login.StaffAsync(doctor);
        await (await client.PostAsync(ExampleBookingController.ForgetsPath, new { })).ShouldBeProblemAsync(HttpStatusCode.InternalServerError, "unexpected");
        Host.Logs.All.ShouldContain(e => e.Level == LogLevel.Error && $"{e.Message} {e.Exception}".Contains(nameof(ExampleForgetsItsLimit)));
        (await Should.ThrowAsync<InvalidOperationException>(() => SendAsync(doctor, new ExampleForgetsItsLimit()))).Message.ShouldContain(nameof(ExampleForgetsItsLimit));
        (await Should.ThrowAsync<InvalidOperationException>(() => Host.AsAsync<ISender, Result<string>>(Caller.Of(doctor), sender => sender.Send(new ExampleLimitedQuery(_ => "every visit")))))
            .Message.ShouldContain(nameof(ExampleLimitedQuery));
        (await Host.EntriesAsync(trial.Id)).ShouldBeEmpty();

        // Whoever has no limit has none to ask for; and a refusal shows nobody anything
        (await SendAsync(trial.Owner, new ExampleForgetsItsLimit())).ShouldSucceed();
        (await SendAsync(doctor, new ExampleLimited(_ => Task.FromResult<Result>(CommonErrors.Conflict)))).ShouldBeRefused(HttpStatusCode.Conflict, "conflict");
    }

    [Fact]
    [Trait("Case", "ACT-060")]
    public async Task An_act_on_patient_data_that_ends_well_without_an_access_line_fails_and_saves_nothing()
    {
        var trial = await Data.Clinic().Trial();
        var staff = await StaffHoldingAsync(trial, Permissions.Patients.List);

        (await Should.ThrowAsync<InvalidOperationException>(() => SendAsync(staff, new ExampleOnPatientData(services => ExampleModules.SaveRowAsync(services, "no line")))))
            .Message.ShouldContain(nameof(ExampleOnPatientData));
        (await SendAsync(staff, new ExampleOnPatientData(_ => Task.FromResult<Result>(CommonErrors.Conflict)))).ShouldBeRefused(HttpStatusCode.Conflict, "conflict");
        (await Host.EntriesAsync(trial.Id)).ShouldBeEmpty();

        (await SendAsync(staff, new ExampleOnPatientData(LogAsync))).ShouldSucceed();
        (await Host.EntriesAsync(trial.Id)).ShouldHaveSingleItem().StaffId.ShouldBe(staff.Id);
    }

    [Fact]
    [Trait("Case", "ACT-071")]
    public async Task An_act_on_patient_data_that_found_nobody_is_well_with_a_line_without_a_patient_and_not_without_one()
    {
        var trial = await Data.Clinic().Trial();
        var staff = await StaffHoldingAsync(trial, Permissions.Patients.List);

        (await SendAsync(staff, new ExampleOnPatientData(async services => await services.GetRequiredService<IAccessLog>()
            .AddAsync(new PatientAccess(null, PatientPart.Of(ExamplePart.File), PatientAccessKind.Opened))))).ShouldSucceed();
        (await Host.EntriesAsync(trial.Id)).ShouldHaveSingleItem();

        await Should.ThrowAsync<InvalidOperationException>(() => SendAsync(staff, new ExampleOnPatientData(_ => Task.FromResult(Result.Success()))));
    }

    [Fact]
    [Trait("Case", "ACT-060")]
    public async Task The_access_line_may_be_saved_by_a_command_it_sent_that_ended_well()
    {
        var trial = await Data.Clinic().Trial();
        var staff = await StaffHoldingAsync(trial, Permissions.Patients.List);
        ExampleOnPatientData Sending(bool endsWell) => new(async services =>
        {
            await services.GetRequiredService<ISender>().Send(new ExampleRun(async inner =>
            {
                (await LogAsync(inner)).ShouldSucceed();
                return endsWell ? Result.Success() : CommonErrors.Conflict;
            }));
            return Result.Success();
        });

        (await SendAsync(staff, Sending(endsWell: true))).ShouldSucceed();
        (await Host.EntriesAsync(trial.Id)).ShouldHaveSingleItem();

        // Its line went back with it
        await Should.ThrowAsync<InvalidOperationException>(() => SendAsync(staff, Sending(endsWell: false)));
        (await Host.EntriesAsync(trial.Id)).ShouldHaveSingleItem();
    }

    [Theory]
    [Trait("Case", "ACT-069")]
    [InlineData(false)]
    [InlineData(true)]
    public async Task An_access_line_that_went_back_with_a_part_of_the_transaction_does_not_count(bool throws)
    {
        var trial = await Data.Clinic().Trial();
        var staff = await StaffHoldingAsync(trial, Permissions.Patients.List);

        async Task<Result> Work(IServiceProvider services)
        {
            try
            {
                await services.GetRequiredService<ITransactionRunner>().RunAsync(async _ =>
                {
                    (await LogAsync(services)).ShouldSucceed();
                    return throws ? throw new ExampleFault() : false;
                }, isKept => isKept);
            }
            catch (ExampleFault)
            {
                // The act goes on without it
            }
            return Result.Success();
        }

        (await Should.ThrowAsync<InvalidOperationException>(() => SendAsync(staff, new ExampleOnPatientData(Work)))).Message.ShouldContain(nameof(ExampleOnPatientData));
        (await Host.EntriesAsync(trial.Id)).ShouldBeEmpty();

        // A line beside the part that went back is enough
        (await SendAsync(staff, new ExampleOnPatientData(async services =>
        {
            (await LogAsync(services)).ShouldSucceed();
            return await Work(services);
        }))).ShouldSucceed();
        (await Host.EntriesAsync(trial.Id)).ShouldHaveSingleItem();
    }

    private sealed class ExampleFault : Exception;

    [Theory]
    [Trait("Case", "ACT-070")]
    [InlineData(false)]
    [InlineData(true)]
    public async Task After_a_passing_database_error_only_the_last_try_counts_for_the_access_line_and_the_limit(bool isLimit)
    {
        var trial = await Data.Clinic().Trial();
        var staff = await StaffHoldingAsync(trial, Permissions.Patients.List, Permissions.Visits.Read);
        await using var copy = App.CreateVariant(services: services =>
        {
            ExampleModules.Add(services);
            services.ConfigureDbContext<AppDbContext>((_, options) =>
                options.UseNpgsql(App.Factory.ConnectionString, npgsql => npgsql.EnableRetryOnFailure(3, TimeSpan.Zero, null)));
        });
        var tries = 0;
        async Task<Result> Work(IServiceProvider services)
        {
            if (++tries > 1) return Result.Success();
            if (isLimit) LimitOf(services);
            else (await LogAsync(services)).ShouldSucceed();
            await services.GetRequiredService<AppDbContext>().Database.ExecuteSqlRawAsync(
                "DO $$ BEGIN RAISE EXCEPTION 'passing' USING ERRCODE = 'serialization_failure'; END $$");
            return Result.Success();
        }

        await using var scope = copy.Services.CreateAsyncScope();
        scope.ServiceProvider.GetRequiredService<CallerOfTheScope>().Caller = Caller.Of(staff);
        using var inClinic = scope.ServiceProvider.GetRequiredService<IClinicScope>().Use(trial.Id);
        await Should.ThrowAsync<InvalidOperationException>(() => scope.ServiceProvider.GetRequiredService<ISender>()
            .Send<Result>(isLimit ? new ExampleLimited(Work) : new ExampleOnPatientData(Work)));

        tries.ShouldBe(2);
        (await Host.EntriesAsync(trial.Id)).ShouldBeEmpty();
    }

    [Fact]
    [Trait("Case", "ACT-061")]
    public async Task A_command_inside_another_asks_for_its_own_limit_only()
    {
        var trial = await Data.Clinic().Trial();
        var doctor = await StaffHoldingAsync(trial, Permissions.Visits.Read, Permissions.Bookings.Edit);
        ExampleLimited Outer(bool asksItself) => new(async services =>
        {
            var sender = services.GetRequiredService<ISender>();
            (await sender.Send(new ExampleLimited(inner =>
            {
                LimitOf(inner).ShouldBe(doctor.Id);
                return Task.FromResult(Result.Success());
            }))).ShouldSucceed();
            // One with an act and no limit between: the outer one's is still there after it
            (await sender.Send(new ExampleBook("inside"))).ShouldSucceed();
            if (asksItself) LimitOf(services).ShouldBe(doctor.Id);
            return Result.Success();
        });

        await Should.ThrowAsync<InvalidOperationException>(() => SendAsync(doctor, Outer(asksItself: false)));
        (await Host.EntriesAsync(trial.Id)).ShouldBeEmpty();
        (await SendAsync(doctor, Outer(asksItself: true))).ShouldSucceed();
    }

    [Fact]
    [Trait("Case", "ACT-061")]
    public async Task Where_no_act_runs_asking_for_a_limit_throws()
    {
        var trial = await Data.Clinic().Trial();

        await Should.ThrowAsync<InvalidOperationException>(() => Host.AsAsync(Caller.Of(trial.Owner), services => Task.FromResult(LimitOf(services))));
        await Should.ThrowAsync<InvalidOperationException>(() => SendAsync(trial.Owner, new ExampleRun(services =>
        {
            LimitOf(services);
            return Task.FromResult(Result.Success());
        })));
    }

    // ---- The system ----

    [Fact]
    [Trait("Case", "ACT-062")]
    public async Task The_system_may_what_an_act_allows_it_and_saves_in_the_clinic_it_is_in()
    {
        var trial = await Data.Clinic().Trial();
        Task<Result> AsTheSystemAsync(IRequest<Result> command) => Host.WithNobodyAsync(trial.Id, isSystem: true, services => services.GetRequiredService<ISender>().Send(command));

        (await AsTheSystemAsync(new ExampleForTheSystemToo(services => ExampleModules.SaveRowAsync(services, "too")))).ShouldSucceed();
        (await AsTheSystemAsync(new ExampleOfTheSystem(services => ExampleModules.SaveRowAsync(services, "alone")))).ShouldSucceed();
        (await AsTheSystemAsync(new ExampleBook("not said"))).ShouldBeRefused(HttpStatusCode.Forbidden, "forbidden");

        (await Host.EntriesAsync(trial.Id)).Select(e => (e.Subject, e.StaffId)).ShouldBe([("too", null), ("alone", null)]);
        // For whoever holds its permission as before
        (await SendAsync(trial.Owner, new ExampleForTheSystemToo(services => ExampleModules.SaveRowAsync(services, "the owner")))).ShouldSucceed();
        (await SendAsync(await StaffHoldingAsync(trial, Permissions.Patients.List), new ExampleForTheSystemToo(_ => throw new InvalidOperationException("not run"))))
            .ShouldBeRefused(HttpStatusCode.Forbidden, "forbidden");
    }

    [Fact]
    [Trait("Case", "ACT-063")]
    public async Task Nobody_becomes_the_system_by_a_request_or_by_a_missing_login()
    {
        var trial = await Data.Clinic().Trial();
        var owner = await Login.StaffAsync(trial.Owner);

        await (await owner.PostAsync(ExampleBookingController.SystemPath, new { isSystem = true })).ShouldBeProblemAsync(HttpStatusCode.Forbidden, "forbidden");
        (await Anonymous().PostAsync(ExampleBookingController.SystemPath, new { isSystem = true })).StatusCode.ShouldBe(HttpStatusCode.Unauthorized);
        (await SendAsync(trial.Owner, new ExampleOfTheSystem(_ => throw new InvalidOperationException("not run")))).ShouldBeRefused(HttpStatusCode.Forbidden, "forbidden");
        foreach (IRequest<Result> command in new IRequest<Result>[]
                 {
                     new ExampleOfTheSystem(_ => throw new InvalidOperationException("not run")), new ExampleForTheSystemToo(_ => throw new InvalidOperationException("not run")),
                 })
            (await Host.WithNobodyAsync(trial.Id, isSystem: false, services => services.GetRequiredService<ISender>().Send(command))).IsSuccess.ShouldBeFalse("nobody signed in isn't the system");
        // And a scope with someone in it can't be made the system's
        await Should.ThrowAsync<InvalidOperationException>(() => Host.AsAsync(Caller.Of(trial.Owner), services =>
        {
            services.GetRequiredService<ISystemCaller>().Enter();
            return Task.FromResult(true);
        }));

        (await Host.EntriesAsync(trial.Id)).ShouldBeEmpty();
    }
}
