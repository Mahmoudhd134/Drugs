using ClinicHub.Application.Features.Foundation.Contract;

namespace ClinicHub.UnitTests.TestSupport;

/// <summary>
/// The nights the clinic's day is tried on, each moment in UTC with what a clock in Cairo shows. The web app's copy: <c>src/test/cairoNights.ts</c>.
/// </summary>
internal static class CairoNights
{
    public static DateTime Utc(string text) => DateTimeOffset.Parse(text).UtcDateTime;

    public static readonly DateOnly Saturday = new(2027, 1, 2);
    public static readonly DateOnly Sunday = new(2027, 1, 3);

    /// <summary>Saturday 2 January 2027, 6 PM.</summary>
    public static readonly DateTime SaturdaySixPm = Utc("2027-01-02T16:00:00Z");
    public static readonly DateTime SaturdayElevenPm = Utc("2027-01-02T21:00:00Z");
    /// <summary>12:00 AM exactly: by the date, Sunday.</summary>
    public static readonly DateTime Midnight = Utc("2027-01-02T22:00:00Z");
    public static readonly DateTime HalfPastMidnight = Utc("2027-01-02T22:30:00Z");
    public static readonly DateTime TwelveForty = Utc("2027-01-02T22:40:00Z");
    public static readonly DateTime TwelveFortyFive = Utc("2027-01-02T22:45:00Z");
    public static readonly DateTime FivePastOne = Utc("2027-01-02T23:05:00Z");
    public static readonly DateTime TenPastOne = Utc("2027-01-02T23:10:00Z");
    /// <summary>Sunday 3 January, 6:05 PM.</summary>
    public static readonly DateTime SundayFivePastSix = Utc("2027-01-03T16:05:00Z");

    /// <summary>Thursday 29 April 2027: at 12:00 AM the clock shows 1:00. So 1:00 AM is the moment of the change itself.</summary>
    public static class Forward
    {
        public static readonly DateOnly Day = new(2027, 4, 29);
        public static readonly DateTime SixPm = Utc("2027-04-29T16:00:00Z");
        /// <summary>11:30 PM.</summary>
        public static readonly DateTime Before = Utc("2027-04-29T21:30:00Z");
        /// <summary>1:20 AM, twenty minutes after 11:59 PM and one.</summary>
        public static readonly DateTime After = Utc("2027-04-29T22:20:00Z");
    }

    /// <summary>Thursday 28 October 2027: at 12:00 AM the clock shows 11:00 PM again.</summary>
    public static class Back
    {
        public static readonly DateOnly Day = new(2027, 10, 28);
        public static readonly DateTime SixPm = Utc("2027-10-28T15:00:00Z");
        /// <summary>11:40 PM, the first time.</summary>
        public static readonly DateTime Before = Utc("2027-10-28T20:40:00Z");
        /// <summary>11:20 PM, the second time: later, though the clock shows less.</summary>
        public static readonly DateTime After = Utc("2027-10-28T21:20:00Z");
        /// <summary>Friday, 12:30 AM.</summary>
        public static readonly DateTime PastMidnight = Utc("2027-10-28T22:30:00Z");
    }

    public static SessionSpan Running(DateTime start) => new(start, null);
}
