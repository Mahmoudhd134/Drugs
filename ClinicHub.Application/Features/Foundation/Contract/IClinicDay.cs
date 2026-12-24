using ClinicHub.Application.Common.Results;

namespace ClinicHub.Application.Features.Foundation.Contract;

/// <summary>
/// The clinic's day: a date without a time. A module never works one out itself. For now a day begins at midnight in Cairo, and "now"
/// is <see cref="TimeProvider"/>'s.
/// </summary>
public interface IClinicDay
{
    Task<Result<DateOnly>> TodayAsync(CancellationToken cancellationToken = default);

    /// <summary>The day a moment belongs to.</summary>
    /// <param name="moment">UTC.</param>
    Task<Result<DateOnly>> DayOfAsync(DateTime moment, CancellationToken cancellationToken = default);

    /// <summary>For asking the database what happened on a day. A day isn't always 24 hours long.</summary>
    Task<Result<DayBounds>> BoundsOfAsync(DateOnly day, CancellationToken cancellationToken = default);
}

/// <param name="Start">UTC: the day's first moment.</param>
/// <param name="End">UTC: the next day's first moment, no longer in this one (<c>Start &lt;= at &amp;&amp; at &lt; End</c>).</param>
public sealed record DayBounds(DateTime Start, DateTime End);
