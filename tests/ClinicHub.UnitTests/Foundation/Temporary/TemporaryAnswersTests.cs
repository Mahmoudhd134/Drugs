using ClinicHub.Application.Common.Access;
using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Foundation.Contract;
using ClinicHub.Application.Features.Foundation.Places;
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
        public Task<Result<DateOnly>> DayOfAsync(DateTime moment, CancellationToken cancellationToken = default) => throw new NotSupportedException();
        public Task<Result<DayBounds>> BoundsOfAsync(DateOnly day, CancellationToken cancellationToken = default) => throw new NotSupportedException();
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

    private static DateTime Utc(string text) => DateTimeOffset.Parse(text).UtcDateTime;

    private static Task<DayBounds> BoundsOfAsync(DateOnly day) => AnswerAsync<IClinicDay, DayBounds>(x => x.BoundsOfAsync(day));

    private static Task<DateOnly> DayOfAsync(DateTime moment) => AnswerAsync<IClinicDay, DateOnly>(x => x.DayOfAsync(moment));

    [Theory]
    [Trait("Case", "ANS-044")]
    [InlineData("2027-01-02", "2027-01-01T22:00:00Z", 24)] // winter
    [InlineData("2027-07-15", "2027-07-14T21:00:00Z", 24)] // summer time
    [InlineData("2027-04-30", "2027-04-29T22:00:00Z", 23)] // the last Friday of April: 0:00 becomes 1:00
    [InlineData("2027-10-28", "2027-10-27T21:00:00Z", 25)] // the last Thursday of October: its last hour comes twice
    public async Task A_day_starts_at_midnight_in_Cairo_and_ends_at_the_next(string day, string start, int hours)
    {
        var bounds = await BoundsOfAsync(DateOnly.Parse(day));

        bounds.ShouldBe(new DayBounds(Utc(start), Utc(start).AddHours(hours)));
        (bounds.Start.Kind, bounds.End.Kind).ShouldBe((DateTimeKind.Utc, DateTimeKind.Utc));
    }

    [Fact]
    [Trait("Case", "ANS-044")]
    [Trait("Case", "ANS-045")]
    public async Task Through_two_years_each_day_begins_where_the_one_before_ends_and_holds_its_moments()
    {
        var previous = await BoundsOfAsync(new DateOnly(2026, 12, 31));
        for (var day = new DateOnly(2027, 1, 1); day.Year < 2029; day = day.AddDays(1))
        {
            var bounds = await BoundsOfAsync(day);
            bounds.Start.ShouldBe(previous.End, $"{day}");
            (await DayOfAsync(bounds.Start)).ShouldBe(day);
            (await DayOfAsync(bounds.End.AddTicks(-1))).ShouldBe(day);
            previous = bounds;
        }
    }

    [Theory]
    [Trait("Case", "ANS-045")]
    [InlineData("2027-01-02T21:59:59Z", "2027-01-02")]
    [InlineData("2027-01-02T22:00:00Z", "2027-01-03")]
    [InlineData("2027-07-15T20:59:59Z", "2027-07-15")]
    [InlineData("2027-07-15T21:00:00Z", "2027-07-16")]
    [InlineData("2027-10-28T20:30:00Z", "2027-10-28")] // 23:30, the first time
    [InlineData("2027-10-28T21:30:00Z", "2027-10-28")] // 23:30, the second time
    [InlineData("2027-10-28T22:00:00Z", "2027-10-29")]
    public async Task A_moment_belongs_to_its_day_in_Cairo(string utc, string day) => (await DayOfAsync(Utc(utc))).ShouldBe(DateOnly.Parse(day));

    // ---- Ways of working ----

    private sealed class ExampleQueueOrder : IWorkingPoint
    {
        public WorkingPoint Point { get; } = new(QueueOrder, [Way("byTime"), Way("byArrival")], "byArrival");
        private static WayOfWorking Way(string key) => new(key, new Sentence($"{key}.name"), new Sentence($"{key}.result"));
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

    private static readonly Subject Service = new("services", "8");

    private sealed class Uses(Func<Subject, IReadOnlyList<Use>> says) : IUsedIn
    {
        public Task<IReadOnlyList<Use>> AnnounceAsync(Subject question, CancellationToken cancellationToken) => Task.FromResult(says(question));
    }

    private static Task<StopAnswer> MayStopAsync(params (string Module, Func<Subject, IReadOnlyList<Use>> Says)[] modules) =>
        AnswerAsync<IStopping, StopAnswer>(stopping => stopping.AskAsync(Service), new ClinicInMemory
        {
            Modules = services =>
            {
                foreach (var (module, says) in modules)
                {
                    services.AddKeyedScoped<IUsedIn>(module, (_, _) => new Uses(says));
                    services.AddSingleton(new AnnouncerLine(typeof(IUsedIn), module, typeof(Uses)));
                }
            },
        });

    [Fact]
    [Trait("Case", "ANS-046")]
    public async Task Where_a_thing_is_used_is_told_by_each_module_and_a_use_that_blocks_keeps_it()
    {
        var (coming, printed) = (new Use(new Sentence("exampleBooking.coming"), 3, Blocks: true), new Use(new Sentence("examplePrintouts.on"), 2, Blocks: false));
        IReadOnlyList<Use> InBookings(Subject of) => of == Service ? [coming] : [];
        IReadOnlyList<Use> OnPaper(Subject of) => of == Service ? [printed] : [];

        var both = await MayStopAsync(("printouts", OnPaper), ("booking", InBookings));
        (both.MayStop, both.MayDelete).ShouldBe((false, false));
        both.UsedIn.Select(u => (u.Module, u.Failed, u.Answers.Single())).ShouldBe([("booking", false, coming), ("printouts", false, printed)]);

        (await MayStopAsync(("printouts", OnPaper))).MayStop.ShouldBeTrue("used, and nothing in the way");

        var mixed = await MayStopAsync(("booking", _ => [printed, coming]), ("services", _ => []));
        mixed.MayStop.ShouldBeFalse("one of a module's uses is enough");
        mixed.UsedIn.Select(u => u.Module).ShouldBe(["booking"], "a module that doesn't use it isn't named");
    }

    [Fact]
    [Trait("Case", "ANS-046")]
    public async Task While_a_module_cannot_say_whether_it_uses_it_the_thing_is_not_stopped()
    {
        var answer = await MayStopAsync(("booking", _ => throw new InvalidOperationException("The example can't answer.")), ("printouts", _ => []));

        answer.MayStop.ShouldBeFalse();
        answer.UsedIn.Single(u => u.Module == "booking").Failed.ShouldBeTrue();
    }

    [Fact]
    [Trait("Case", "ANS-016")]
    public async Task A_thing_may_be_stopped_without_counts_and_not_deleted()
    {
        var answer = await AnswerAsync<IStopping, StopAnswer>(stopping => stopping.AskAsync(Service));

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
