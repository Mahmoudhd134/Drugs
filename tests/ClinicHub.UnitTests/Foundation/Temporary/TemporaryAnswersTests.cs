using ClinicHub.Application.Common.Access;
using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Foundation.Contract;
using ClinicHub.UnitTests.TestSupport;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Shouldly;
using Place = ClinicHub.UnitTests.TestSupport.Place;

namespace ClinicHub.UnitTests.Foundation.Temporary;

/// <summary>
/// The temporary answers that need no database (foundation tech § Mechanisms and their temporary answers). Those that are kept
/// or read rows: tests/ClinicHub.IntegrationTests/Foundation.
/// </summary>
[Trait("Area", "access")]
public class TemporaryAnswersTests
{
    private const string QueueOrder = "exampleBooking.queueOrder";

    private static async Task<T> AnswerAsync<TMechanism, T>(Func<TMechanism, Task<Result<T>>> ask, ClinicInMemory clinic = null)
    {
        var result = await (clinic ?? new ClinicInMemory()).AskAsync(ask);
        result.IsSuccess.ShouldBeTrue(result.Error?.Code);
        return result.Data;
    }

    private static Task<DateOnly> DayAtAsync(string utc) =>
        AnswerAsync<IClinicDay, DateOnly>(day => day.TodayAsync(), new ClinicInMemory { Now = DateTimeOffset.Parse(utc) });

    // ---- Replacing one ----

    /// <summary>A module that asks a mechanism: it knows the interface only.</summary>
    private sealed class ExampleBooking(IClinicDay day)
    {
        public async Task<Result<string>> TitleAsync()
        {
            var today = await day.TodayAsync();
            return today.IsSuccess ? $"Bookings of {today.Data:yyyy-MM-dd}" : today.Error;
        }
    }

    private sealed class RealClinicDay : IClinicDay
    {
        public Task<Result<DateOnly>> TodayAsync(CancellationToken cancellationToken = default) => Task.FromResult<Result<DateOnly>>(new DateOnly(2030, 5, 6));
    }

    [Fact]
    [Trait("Case", "ANS-003")]
    public async Task A_mechanism_replaced_in_its_registration_answers_the_module_that_asks_unchanged()
    {
        static void Module(IServiceCollection services) => services.AddScoped<ExampleBooking>();

        (await AnswerAsync<ExampleBooking, string>(m => m.TitleAsync(), new ClinicInMemory { Modules = Module })).ShouldBe("Bookings of 2027-01-02");
        (await AnswerAsync<ExampleBooking, string>(m => m.TitleAsync(), new ClinicInMemory
        {
            Modules = services =>
            {
                Module(services);
                services.Single(d => d.ServiceType == typeof(IClinicDay)).ShouldNotBeNull("one line to change");
                services.Replace(ServiceDescriptor.Scoped<IClinicDay, RealClinicDay>());
            },
        })).ShouldBe("Bookings of 2030-05-06");
    }

    // ---- The day ----

    [Fact]
    [Trait("Case", "ANS-004")]
    public async Task The_clinics_day_is_the_date_in_Cairo() => (await DayAtAsync("2027-01-02T19:00:00Z")).ShouldBe(new DateOnly(2027, 1, 2));

    [Theory]
    [Trait("Case", "ANS-005")]
    [InlineData("2027-01-02T21:59:59Z", "2027-01-02")] // 23:59:59 in winter
    [InlineData("2027-01-02T22:30:00Z", "2027-01-03")] // 0:30, still the day before in UTC
    [InlineData("2027-07-15T20:30:00Z", "2027-07-15")] // 23:30 in summer time
    [InlineData("2027-07-15T21:30:00Z", "2027-07-16")] // 0:30 in summer time: 23:30 without it
    public async Task Around_midnight_the_day_is_Cairos_in_winter_and_in_summer_time(string utc, string day) =>
        (await DayAtAsync(utc)).ShouldBe(DateOnly.Parse(day));

    // ---- Ways of working ----

    private sealed class ExampleQueueOrder : IWorkingPoint
    {
        public WorkingPoint Point { get; } = new(QueueOrder, ["byTime", "byArrival"], "byArrival");
    }

    [Fact]
    [Trait("Case", "ANS-006")]
    public async Task A_point_is_worked_in_its_suggested_way_and_an_undeclared_one_throws_and_is_named()
    {
        var clinic = new ClinicInMemory { Modules = services => services.AddScoped<IWorkingPoint, ExampleQueueOrder>() };

        (await AnswerAsync<IWaysOfWorking, string>(ways => ways.GetAsync(QueueOrder), clinic)).ShouldBe("byArrival");
        (await Should.ThrowAsync<Exception>(() => clinic.AskAsync<IWaysOfWorking, Result<string>>(ways => ways.GetAsync("exampleBooking.nobodys"))))
            .Message.ShouldContain("exampleBooking.nobodys");
    }

    // ---- The others ----

    [Fact]
    [Trait("Case", "ANS-008")]
    public async Task The_clinic_has_no_short_name_phone_or_address_and_one_place() =>
        (await AnswerAsync<IClinicProfile, ClinicProfile>(profile => profile.GetAsync())).ShouldBe(new ClinicProfile(null, null, null, 1));

    [Fact]
    [Trait("Case", "ANS-016")]
    public async Task A_thing_may_be_stopped_without_counts_and_not_deleted()
    {
        var answer = await AnswerAsync<IStopping, StopAnswer>(stopping => stopping.AskAsync("exampleService", "8"));

        (answer.MayStop, answer.MayDelete).ShouldBe((true, false));
        answer.UsedIn.ShouldBeEmpty();
    }

    [Theory]
    [Trait("Case", "ANS-022")]
    [InlineData(Place.TrialClinic, true)]
    [InlineData(Place.OrdinaryClinic, false)]
    [InlineData(Place.TemplateClinic, false)]
    [InlineData(Place.Platform, false)]
    public async Task Every_part_is_released_to_a_trial_clinic_alone_and_the_patients_are_the_ordinary_ones_everywhere(Place place, bool released)
    {
        var here = new ClinicInMemory { Place = place, IsOwner = true };

        foreach (var part in Enum.GetValues<Part>())
            (await here.AskAsync<IReleases, bool>(releases => releases.IsReleasedAsync(part))).ShouldBe(released, part.ToString());
        (await here.AskAsync<ITestMode, PatientsShown>(mode => Task.FromResult(mode.Current))).ShouldBe(PatientsShown.Ordinary);
        (await here.AskAsync<ITestMode, bool>(mode => mode.IsTestPatientAsync(1))).ShouldBeFalse();
    }
}
