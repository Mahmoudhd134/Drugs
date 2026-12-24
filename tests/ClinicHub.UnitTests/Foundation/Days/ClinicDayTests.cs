using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Foundation.Contract;
using ClinicHub.Application.Features.Foundation.Places;
using ClinicHub.UnitTests.TestSupport;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Shouldly;

namespace ClinicHub.UnitTests.Foundation.Days;

/// <summary>
/// <see cref="IClinicDay"/> beside modules that keep sessions: an evening that ends after midnight keeps its day. The session is Saturday
/// 2 January's, from 6 PM, unless said (<see cref="CairoNights"/>). Days without a session: also TemporaryAnswersTests.
/// </summary>
[Trait("Area", "access")]
public class ClinicDayTests
{
    // ---- The modules ----

    /// <summary>A module that keeps sessions, and what it says when it is asked for a day's.</summary>
    private sealed record Module(string Name, Func<DateOnly, IReadOnlyList<SessionSpan>> Says)
    {
        public static Module Keeping(DateOnly day, params SessionSpan[] sessions) => new("booking", asked => asked == day ? sessions : []);
    }

    private sealed class ExampleSessions(Func<DateOnly, IReadOnlyList<SessionSpan>> says) : IClinicSessions
    {
        public Task<IReadOnlyList<SessionSpan>> AnnounceAsync(SessionsOn question, CancellationToken cancellationToken) => Task.FromResult(says(question.Day));
    }

    private static void Add(IServiceCollection services, Module[] modules)
    {
        // What AddAnnouncer registers, for a module a test made itself
        foreach (var module in modules)
            services.AddKeyedScoped<IClinicSessions>(module.Name, (_, _) => new ExampleSessions(module.Says))
                .AddSingleton(new AnnouncerLine(typeof(IClinicSessions), module.Name, typeof(ExampleSessions)));
    }

    private static ClinicInMemory At(DateTime now, params Module[] modules) => new() { Now = now, Modules = services => Add(services, modules) };

    private static SessionSpan Saturdays(DateTime? end) => new(CairoNights.SaturdaySixPm, end);
    private static Module SaturdayRunning => Module.Keeping(CairoNights.Saturday, Saturdays(end: null));
    private static Module SaturdayEndedAt(DateTime end) => Module.Keeping(CairoNights.Saturday, Saturdays(end));

    // ---- The questions ----

    private static async Task<T> AnswerAsync<T>(ClinicInMemory clinic, Func<IClinicDay, Task<Result<T>>> ask)
    {
        var result = await clinic.AskAsync(ask);
        result.Errors.ShouldBeEmpty();
        return result.Data;
    }

    private static Task<DateOnly> TodayAsync(ClinicInMemory clinic) => AnswerAsync(clinic, day => day.TodayAsync());
    private static Task<DateOnly> DayOfAsync(ClinicInMemory clinic, DateTime moment) => AnswerAsync(clinic, day => day.DayOfAsync(moment));
    private static Task<DateTime?> StartOfAsync(ClinicInMemory clinic, DateOnly date) => AnswerAsync(clinic, day => day.StartOfAsync(date));

    /// <summary>The time on a clock in Cairo.</summary>
    private static string ClockAt(DateTime moment) => TimeZoneInfo.ConvertTimeFromUtc(moment, TimeZoneInfo.FindSystemTimeZoneById("Africa/Cairo")).ToString("yyyy-MM-dd HH:mm");

    // ---- A thing's day ----

    /// <summary>Money taken, as a module records it: the time it happened, and the day of its session's start, or of the time itself when it follows none.</summary>
    private sealed record Taken(DateOnly Day, DateTime At);

    private static async Task<Taken> TakeAsync(ClinicInMemory clinic, DateTime at, DateTime? sessionStart = null) => new(await DayOfAsync(clinic, sessionStart ?? at), at);

    public static TheoryData<DateTime, DateTime?> WhenItIsWritten => new()
    {
        { CairoNights.TwelveForty, null },
        { CairoNights.TenPastOne, CairoNights.FivePastOne },
        { CairoNights.SundayFivePastSix, CairoNights.FivePastOne },
    };

    [Theory]
    [Trait("Case", "DAY-001")]
    [MemberData(nameof(WhenItIsWritten))]
    public async Task What_follows_the_evenings_session_has_its_day_and_keeps_its_own_time(DateTime written, DateTime? sessionEnd)
    {
        var clinic = At(written, Module.Keeping(CairoNights.Saturday, Saturdays(sessionEnd)));

        var taken = await TakeAsync(clinic, CairoNights.TwelveForty, CairoNights.SaturdaySixPm);

        taken.Day.ShouldBe(CairoNights.Saturday);
        ClockAt(taken.At).ShouldBe("2027-01-03 00:40");
        // The session gives the day, not the evening: without one the same time is Sunday's
        (await TakeAsync(At(written), CairoNights.TwelveForty)).Day.ShouldBe(CairoNights.Sunday);
    }

    // ---- Today ----

    public static TheoryData<DateTime> AfterMidnight => [CairoNights.Midnight, CairoNights.TwelveFortyFive];

    [Theory]
    [Trait("Case", "DAY-002")]
    [MemberData(nameof(AfterMidnight))]
    public async Task While_yesterdays_session_runs_the_day_is_still_yesterday(DateTime now)
    {
        (await TodayAsync(At(now, SaturdayRunning))).ShouldBe(CairoNights.Saturday);
        (await TodayAsync(At(now, SaturdayEndedAt(CairoNights.SaturdayElevenPm)))).ShouldBe(CairoNights.Sunday);
    }

    [Fact]
    [Trait("Case", "DAY-003")]
    public async Task Once_that_session_ended_the_day_is_the_new_one()
    {
        (await TodayAsync(At(CairoNights.TwelveFortyFive, SaturdayRunning))).ShouldBe(CairoNights.Saturday);

        (await TodayAsync(At(CairoNights.TenPastOne, SaturdayEndedAt(CairoNights.FivePastOne)))).ShouldBe(CairoNights.Sunday);
    }

    [Theory]
    [Trait("Case", "DAY-004")]
    [InlineData(false)]
    [InlineData(true)]
    public async Task One_session_that_runs_is_enough_whoever_says_it_and_in_any_order(bool turnedRound)
    {
        SessionSpan[] both = [Saturdays(CairoNights.SaturdayElevenPm), Saturdays(end: null)];
        Module[] two =
        [
            SaturdayEndedAt(CairoNights.SaturdayElevenPm) with { Name = turnedRound ? "visits" : "booking" },
            SaturdayRunning with { Name = turnedRound ? "booking" : "visits" },
        ];

        (await TodayAsync(At(CairoNights.HalfPastMidnight, Module.Keeping(CairoNights.Saturday, turnedRound ? [.. both.Reverse()] : both)))).ShouldBe(CairoNights.Saturday);
        (await TodayAsync(At(CairoNights.HalfPastMidnight, two))).ShouldBe(CairoNights.Saturday);

        // Both ended: nothing holds the day back
        (await TodayAsync(At(CairoNights.HalfPastMidnight, [.. two.Select(m => SaturdayEndedAt(CairoNights.SaturdayElevenPm) with { Name = m.Name })]))).ShouldBe(CairoNights.Sunday);
    }

    [Fact]
    [Trait("Case", "DAY-005")]
    public async Task With_no_session_running_the_day_is_the_date_in_Cairo_at_every_hour()
    {
        Module[] none = [new("booking", _ => []), Module.Keeping(CairoNights.Saturday, Saturdays(CairoNights.SaturdayElevenPm)) with { Name = "visits" }];

        for (var hour = 0; hour < 24; hour++)
        {
            var now = CairoNights.Midnight.AddHours(hour);
            (await TodayAsync(At(now))).ShouldBe(CairoNights.Sunday, $"nobody announces, {hour}:00");
            (await TodayAsync(At(now, none))).ShouldBe(CairoNights.Sunday, $"none runs, {hour}:00");
            (await TodayAsync(At(now.AddTicks(-1)))).ShouldBe(hour == 0 ? CairoNights.Saturday : CairoNights.Sunday, $"just before {hour}:00");
        }
    }

    // ---- A module that can't answer ----

    private sealed class SessionsThatThrow : IClinicSessions
    {
        public Task<IReadOnlyList<SessionSpan>> AnnounceAsync(SessionsOn question, CancellationToken cancellationToken) =>
            throw new InvalidOperationException("The example can't say its sessions.");
    }

    private sealed class SessionsWithoutAnswer : IClinicSessions
    {
        public Task<IReadOnlyList<SessionSpan>> AnnounceAsync(SessionsOn question, CancellationToken cancellationToken) => Task.FromResult<IReadOnlyList<SessionSpan>>(null);
    }

    private sealed class SessionsThatCannotBeBuilt : IClinicSessions
    {
        public SessionsThatCannotBeBuilt() => throw new InvalidOperationException("The example can't be built.");
        public Task<IReadOnlyList<SessionSpan>> AnnounceAsync(SessionsOn question, CancellationToken cancellationToken) => Task.FromResult<IReadOnlyList<SessionSpan>>([]);
    }

    public static TheoryData<string, bool> WhoFails
    {
        get
        {
            var all = new TheoryData<string, bool>();
            foreach (var name in new[] { nameof(SessionsThatThrow), nameof(SessionsWithoutAnswer), nameof(SessionsThatCannotBeBuilt) })
                foreach (var besideAnother in new[] { false, true })
                    all.Add(name, besideAnother);
            return all;
        }
    }

    [Theory]
    [Trait("Case", "DAY-006")]
    [MemberData(nameof(WhoFails))]
    public async Task When_a_module_cannot_say_its_sessions_the_question_fails_the_log_names_it_and_no_day_is_guessed(string failing, bool besideAnother)
    {
        // "visits" is asked after "booking" and before "wards"
        Module[] others = besideAnother ? [SaturdayRunning, SaturdayRunning with { Name = "wards" }] : [];
        var questions = new Dictionary<string, Func<IClinicDay, Task<object>>>
        {
            ["today"] = async day => Found(await day.TodayAsync()),
            ["the day of a moment"] = async day => Found(await day.DayOfAsync(CairoNights.TwelveForty)),
            ["the start of a day"] = async day => Found(await day.StartOfAsync(CairoNights.Sunday)),
            ["the bounds of a day"] = async day => Found(await day.BoundsOfAsync(CairoNights.Sunday)),
        };

        foreach (var (question, ask) in questions)
        {
            var logs = new KeptLogs();
            var clinic = new ClinicInMemory
            {
                Now = CairoNights.TwelveForty,
                Modules = services =>
                {
                    services.AddSingleton<ILoggerProvider>(logs);
                    Add(services, others);
                    _ = failing switch
                    {
                        nameof(SessionsThatThrow) => services.AddAnnouncer<IClinicSessions, SessionsThatThrow>("visits"),
                        nameof(SessionsWithoutAnswer) => services.AddAnnouncer<IClinicSessions, SessionsWithoutAnswer>("visits"),
                        _ => services.AddAnnouncer<IClinicSessions, SessionsThatCannotBeBuilt>("visits"),
                    };
                },
            };

            object answer = null;
            try
            {
                answer = await clinic.AskAsync(ask);
            }
            catch (Exception)
            {
                // It may fail by an exception as well as by an error
            }

            answer.ShouldBeNull(question);
            logs.Warnings.ShouldContain(text => text.Contains(failing), question);
        }

        (await TodayAsync(At(CairoNights.TwelveForty, SaturdayRunning))).ShouldBe(CairoNights.Saturday, "a module that answers is believed");
    }

    /// <summary>What was answered, "nothing yet" too; null = the question failed.</summary>
    private static object Found<T>(Result<T> result) => result.IsSuccess ? $"{result.Data}" : null;

    // ---- Moments of before ----

    public static TheoryData<DateTime> LaterMoments => [CairoNights.Utc("2027-01-03T10:00:00Z"), CairoNights.Utc("2027-01-10T10:00:00Z")];

    [Theory]
    [Trait("Case", "DAY-007")]
    [MemberData(nameof(LaterMoments))]
    public async Task A_moment_in_the_past_is_asked_about_as_it_was_then(DateTime noon)
    {
        var asked = new List<DateOnly>();
        var module = SaturdayEndedAt(CairoNights.FivePastOne);
        var clinic = At(noon, module with
        {
            Says = day =>
            {
                asked.Add(day);
                return module.Says(day);
            },
        });

        (await DayOfAsync(clinic, CairoNights.HalfPastMidnight)).ShouldBe(CairoNights.Saturday);
        asked.ShouldContain(CairoNights.Saturday);

        (await DayOfAsync(clinic, CairoNights.TenPastOne)).ShouldBe(CairoNights.Sunday, "it had ended by then");
        (await TodayAsync(clinic)).ShouldBe(DateOnly.FromDateTime(noon));
    }

    // ---- From a day on ----

    [Fact]
    [Trait("Case", "DAY-009")]
    public async Task What_starts_on_a_day_waits_for_the_end_of_the_evening_before_it()
    {
        // A price: "300, from Sunday 350"
        static async Task<int> PriceAsync(ClinicInMemory clinic)
        {
            var start = await StartOfAsync(clinic, CairoNights.Sunday);
            return start is { } at && at <= clinic.Now.UtcDateTime ? 350 : 300;
        }

        (await StartOfAsync(At(CairoNights.HalfPastMidnight, SaturdayRunning), CairoNights.Sunday)).ShouldBeNull("it hasn't started");
        (await PriceAsync(At(CairoNights.HalfPastMidnight, SaturdayRunning))).ShouldBe(300);

        var ended = SaturdayEndedAt(CairoNights.FivePastOne);
        var start = (await StartOfAsync(At(CairoNights.TenPastOne, ended), CairoNights.Sunday)).ShouldNotBeNull();
        (start, start.Kind).ShouldBe((CairoNights.FivePastOne, DateTimeKind.Utc));
        (await PriceAsync(At(CairoNights.FivePastOne, ended))).ShouldBe(350, "from that very moment");
        (await TodayAsync(At(CairoNights.FivePastOne, ended))).ShouldBe(CairoNights.Sunday, "the day and what starts on it agree");
        // The last of two
        (await StartOfAsync(At(CairoNights.TenPastOne, Module.Keeping(CairoNights.Saturday, Saturdays(CairoNights.FivePastOne), Saturdays(CairoNights.HalfPastMidnight))),
            CairoNights.Sunday)).ShouldBe(CairoNights.FivePastOne);

        // Without a session after midnight: midnight itself
        foreach (var modules in new Module[][] { [], [SaturdayEndedAt(CairoNights.SaturdayElevenPm)] })
        {
            (await StartOfAsync(At(CairoNights.Midnight, modules), CairoNights.Sunday)).ShouldBe(CairoNights.Midnight);
            (await PriceAsync(At(CairoNights.Midnight.AddTicks(-1), modules))).ShouldBe(300);
            (await PriceAsync(At(CairoNights.Midnight, modules))).ShouldBe(350);
        }
    }

    [Fact]
    [Trait("Case", "DAY-009")]
    public async Task A_session_holds_back_the_day_after_it_and_no_other()
    {
        var clinic = At(CairoNights.HalfPastMidnight, SaturdayRunning);

        (await StartOfAsync(clinic, CairoNights.Sunday)).ShouldBeNull();
        (await StartOfAsync(clinic, CairoNights.Saturday)).ShouldBe(CairoNights.Midnight.AddDays(-1));
        (await StartOfAsync(clinic, CairoNights.Sunday.AddDays(1))).ShouldBe(CairoNights.Midnight.AddDays(1));
    }

    // ---- The nights the clock changes ----

    [Fact]
    [Trait("Case", "DAY-010")]
    public async Task Over_the_night_the_clock_goes_forward_both_have_the_sessions_day_in_their_order()
    {
        // 1:00 AM is the moment of the change, so a session until then has nothing after it: this one still runs at 1:20
        var session = Module.Keeping(CairoNights.Forward.Day, CairoNights.Running(CairoNights.Forward.SixPm));

        await ShouldKeepTheDayAsync(session, CairoNights.Forward.Day, CairoNights.Forward.SixPm, CairoNights.Forward.Before, CairoNights.Forward.After);

        (ClockAt(CairoNights.Forward.Before), ClockAt(CairoNights.Forward.After)).ShouldBe(("2027-04-29 23:30", "2027-04-30 01:20"));
        (await TodayAsync(At(CairoNights.Forward.After))).ShouldBe(CairoNights.Forward.Day.AddDays(1), "no session, no yesterday");
        (await StartOfAsync(At(CairoNights.Forward.After), CairoNights.Forward.Day.AddDays(1))).ShouldBe(CairoNights.Utc("2027-04-29T22:00:00Z"));
    }

    [Fact]
    [Trait("Case", "DAY-010")]
    public async Task Over_the_night_the_clock_goes_back_both_have_the_sessions_day_in_the_order_they_happened()
    {
        var session = Module.Keeping(CairoNights.Back.Day, CairoNights.Running(CairoNights.Back.SixPm));

        await ShouldKeepTheDayAsync(session, CairoNights.Back.Day, CairoNights.Back.SixPm, CairoNights.Back.Before, CairoNights.Back.After, CairoNights.Back.PastMidnight);

        // The clock shows less for the later one, so an order by the clock would be wrong
        (ClockAt(CairoNights.Back.Before), ClockAt(CairoNights.Back.After)).ShouldBe(("2027-10-28 23:40", "2027-10-28 23:20"));
        (await TodayAsync(At(CairoNights.Back.After))).ShouldBe(CairoNights.Back.Day, "its last hour comes twice");
        (await TodayAsync(At(CairoNights.Back.PastMidnight))).ShouldBe(CairoNights.Back.Day.AddDays(1), "no session, no yesterday");
    }

    /// <summary>Records something at each moment, of the session and of none, then reads them in the order of their times.</summary>
    private static async Task ShouldKeepTheDayAsync(Module session, DateOnly day, DateTime sessionStart, params DateTime[] moments)
    {
        foreach (var start in new DateTime?[] { sessionStart, null })
        {
            var things = new List<Taken>();
            foreach (var moment in moments.Reverse()) things.Add(await TakeAsync(At(moment, session), moment, start));

            things.OrderBy(t => t.At).ShouldBe(moments.Select(at => new Taken(day, at)));
        }
    }

    // ---- A session nobody closed ----

    [Fact]
    [Trait("Case", "DAY-011")]
    public async Task A_session_nobody_closed_holds_the_day_until_its_module_says_it_is_over()
    {
        (await TodayAsync(At(CairoNights.SundayFivePastSix, SaturdayRunning))).ShouldBe(CairoNights.Saturday);

        // Over when the first one of the new day began, at 6 PM
        (await TodayAsync(At(CairoNights.SundayFivePastSix, SaturdayEndedAt(CairoNights.SundayFivePastSix.AddMinutes(-5))))).ShouldBe(CairoNights.Sunday);
    }

    [Fact]
    [Trait("Case", "DAY-017")]
    public async Task A_session_that_began_two_days_ago_holds_nothing_back()
    {
        var friday = CairoNights.Saturday.AddDays(-1);
        var fridays = CairoNights.Running(CairoNights.SaturdaySixPm.AddDays(-1));
        var module = Module.Keeping(friday, fridays);

        (await TodayAsync(At(CairoNights.HalfPastMidnight.AddDays(-1), module))).ShouldBe(friday, "it held its own night");

        (await TodayAsync(At(CairoNights.HalfPastMidnight, module))).ShouldBe(CairoNights.Sunday);
        (await StartOfAsync(At(CairoNights.HalfPastMidnight, module), CairoNights.Sunday)).ShouldBe(CairoNights.Midnight);
        // Nor from a module that sends it whatever day it is asked about
        (await TodayAsync(At(CairoNights.HalfPastMidnight, new Module("booking", _ => [fridays])))).ShouldBe(CairoNights.Sunday);
    }

    /// <summary>An evening nobody closed, and the latest moment it can hold: the midnight after the day that waits for it.</summary>
    public static TheoryData<DateOnly, DateTime, DateTime> EveningsNobodyClosed => new()
    {
        { CairoNights.Saturday, CairoNights.SaturdaySixPm, MondayMidnight },
        { CairoNights.Forward.Day, CairoNights.Forward.SixPm, CairoNights.Utc("2027-04-30T21:00:00Z") },
        { CairoNights.Back.Day, CairoNights.Back.SixPm, CairoNights.Utc("2027-10-29T22:00:00Z") },
    };

    private static readonly DateTime MondayMidnight = CairoNights.Utc("2027-01-03T22:00:00Z");

    [Theory]
    [Trait("Case", "DAY-019")]
    [MemberData(nameof(EveningsNobodyClosed))]
    public async Task The_day_after_an_evening_nobody_closed_starts_at_the_next_midnight_and_not_before(DateOnly evening, DateTime sixPm, DateTime latest)
    {
        var session = Module.Keeping(evening, CairoNights.Running(sixPm));
        var waiting = evening.AddDays(1);

        foreach (var before in new[] { sixPm, latest.AddHours(-22), latest.AddTicks(-1) })
            (await StartOfAsync(At(before, session), waiting)).ShouldBeNull($"at {before:O} it may still be held");
        foreach (var now in new[] { latest, latest.AddTicks(1), latest.AddHours(10), latest.AddDays(7) })
        {
            var start = (await StartOfAsync(At(now, session), waiting)).ShouldNotBeNull($"at {now:O} nothing holds it any more");
            (start, start.Kind).ShouldBe((latest, DateTimeKind.Utc), $"{now:O}");
        }
    }

    [Theory]
    [Trait("Case", "DAY-019")]
    [MemberData(nameof(EveningsNobodyClosed))]
    public async Task Today_and_the_starts_of_the_days_agree_at_every_moment_of_an_evening_nobody_closed(DateOnly evening, DateTime sixPm, DateTime latest)
    {
        var session = Module.Keeping(evening, CairoNights.Running(sixPm));
        var moments = Enumerable.Range(0, 60).Select(hour => sixPm.AddHours(hour)).Concat([latest.AddTicks(-1), latest, latest.AddTicks(1), latest.AddDays(7)]);

        foreach (var now in moments)
        {
            var clinic = At(now, session);
            var today = await TodayAsync(clinic);
            foreach (var day in Enumerable.Range(-1, 10).Select(evening.AddDays))
                // What starts "from this day" holds as soon as today is that day or a later one
                (await StartOfAsync(clinic, day) <= now).ShouldBe(day <= today, $"at {now:O} today is {today:O}, asked for {day:O}");
        }
    }

    // ---- From where to where ----

    /// <summary>How Saturday's session ended, and when Sunday then begins.</summary>
    public static TheoryData<string, DateTime?, DateTime> HowTheEveningEnds => new()
    {
        { "it still runs", null, MondayMidnight },
        { "at 1:05 AM", CairoNights.FivePastOne, CairoNights.FivePastOne },
        { "at 11 PM", CairoNights.SaturdayElevenPm, CairoNights.Midnight },
        { "closed on Monday at noon", CairoNights.Utc("2027-01-04T10:00:00Z"), MondayMidnight },
    };

    [Theory]
    [Trait("Case", "DAY-020")]
    [MemberData(nameof(HowTheEveningEnds))]
    public async Task A_day_with_a_session_lasts_until_it_ends_and_the_next_midnight_at_the_latest(string how, DateTime? end, DateTime sundayBegins)
    {
        foreach (var now in new[] { CairoNights.HalfPastMidnight, CairoNights.Utc("2027-01-10T10:00:00Z") })
        {
            var clinic = At(now, Module.Keeping(CairoNights.Saturday, Saturdays(end)));
            Task<DayBounds> BoundsAsync(DateOnly day) => AnswerAsync(clinic, x => x.BoundsOfAsync(day));

            (await BoundsAsync(CairoNights.Saturday)).ShouldBe(new DayBounds(CairoNights.Midnight.AddDays(-1), sundayBegins), how);
            (await BoundsAsync(CairoNights.Sunday)).ShouldBe(new DayBounds(sundayBegins, MondayMidnight), how);

            // Neighbours meet, and each day holds its own first and last moment
            var previous = await BoundsAsync(CairoNights.Saturday.AddDays(-1));
            foreach (var day in Enumerable.Range(0, 5).Select(CairoNights.Saturday.AddDays))
            {
                var bounds = await BoundsAsync(day);
                bounds.Start.ShouldBe(previous.End, $"{how}, {day:O}");
                if (bounds.Start < bounds.End)
                {
                    (await DayOfAsync(clinic, bounds.Start)).ShouldBe(day, how);
                    (await DayOfAsync(clinic, bounds.End.AddTicks(-1))).ShouldBe(day, how);
                }
                previous = bounds;
            }
        }
    }
}
