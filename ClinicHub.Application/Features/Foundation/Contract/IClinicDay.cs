using ClinicHub.Application.Common.Results;

namespace ClinicHub.Application.Features.Foundation.Contract;

/// <summary>
/// The clinic's day: a date without a time. A module never works one out itself. A thing that follows a session has the day the
/// session began (<see cref="DayOfAsync"/> of its start). Anything else has the date in Cairo, unless a session of the day before still ran at that
/// moment (<see cref="IClinicSessions"/>): then that day. "Now" is <see cref="TimeProvider"/>'s.
/// </summary>
public interface IClinicDay
{
    Task<Result<DateOnly>> TodayAsync(CancellationToken cancellationToken = default);

    /// <summary>The day a moment belongs to.</summary>
    /// <param name="moment">UTC.</param>
    Task<Result<DateOnly>> DayOfAsync(DateTime moment, CancellationToken cancellationToken = default);

    /// <summary>
    /// When what starts "from this day" starts, in UTC: midnight, or the end of the last session of the day before when that is later.
    /// Null while such a session still runs: it hasn't started.
    /// </summary>
    Task<Result<DateTime?>> StartOfAsync(DateOnly day, CancellationToken cancellationToken = default);

    /// <summary>For asking the database what happened on a day. A day isn't always 24 hours long.</summary>
    Task<Result<DayBounds>> BoundsOfAsync(DateOnly day, CancellationToken cancellationToken = default);
}

/// <param name="Start">UTC: the day's first moment.</param>
/// <param name="End">UTC: the next day's first moment, no longer in this one (<c>Start &lt;= at &amp;&amp; at &lt; End</c>).</param>
public sealed record DayBounds(DateTime Start, DateTime End);
