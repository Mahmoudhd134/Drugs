using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Foundation.Contract;
using ClinicHub.Application.Features.Foundation.Temporary;
using ClinicHub.Application.Features.Platform.Contract;

namespace ClinicHub.Application.Features.Foundation.Days;

/// <inheritdoc />
/// <remarks>
/// One rule for every question: a day begins at its midnight in Cairo, or when the last session of the day before ends, and at the next midnight at the latest.
/// So only the day before can hold a day back, and a session nobody closed holds back one day, not all that follow.
/// </remarks>
internal sealed class ClinicDay(ICurrentClinic clinic, IPlaceReader places, TimeProvider clock) : IClinicDay
{
    private static readonly TimeZoneInfo Cairo = TimeZoneInfo.FindSystemTimeZoneById("Africa/Cairo");

    public Task<Result<DateOnly>> TodayAsync(CancellationToken cancellationToken = default) =>
        DayOfAsync(clock.GetUtcNow().UtcDateTime, cancellationToken);

    public async Task<Result<DateOnly>> DayOfAsync(DateTime moment, CancellationToken cancellationToken = default)
    {
        if (!await clinic.IsTrialAsync(cancellationToken))
            return FoundationErrors.NotReleased;
        var date = DateInCairo(moment);
        var begins = await BeginningOfAsync(date, cancellationToken);
        if (!begins.IsSuccess)
            return begins.Error;
        return moment < begins.Data.At ? date.AddDays(-1) : date;
    }

    public async Task<Result<DateTime?>> StartOfAsync(DateOnly day, CancellationToken cancellationToken = default)
    {
        if (!await clinic.IsTrialAsync(cancellationToken))
            return FoundationErrors.NotReleased;
        var begins = await BeginningOfAsync(day, cancellationToken);
        if (!begins.IsSuccess)
            return begins.Error;
        // Held back until the latest moment it can begin, and no longer, though nobody ever closes that session
        var isWaiting = begins.Data.IsHeldBack && clock.GetUtcNow().UtcDateTime < begins.Data.At;
        return isWaiting ? (DateTime?)null : begins.Data.At;
    }

    public async Task<Result<DayBounds>> BoundsOfAsync(DateOnly day, CancellationToken cancellationToken = default)
    {
        if (!await clinic.IsTrialAsync(cancellationToken))
            return FoundationErrors.NotReleased;
        var begins = await BeginningOfAsync(day, cancellationToken);
        if (!begins.IsSuccess)
            return begins.Error;
        var next = await BeginningOfAsync(day.AddDays(1), cancellationToken);
        if (!next.IsSuccess)
            return next.Error;
        return new DayBounds(begins.Data.At, next.Data.At);
    }

    /// <param name="At">The day's first moment, as far as it is known.</param>
    /// <param name="IsHeldBack">A session of the day before still runs: until <paramref name="At"/>, the latest it can, the day hasn't begun.</param>
    private sealed record Beginning(DateTime At, bool IsHeldBack);

    private async Task<Result<Beginning>> BeginningOfAsync(DateOnly day, CancellationToken cancellationToken)
    {
        var dayBefore = day.AddDays(-1);
        var modules = await places.ReadByModuleAsync<IClinicSessions, SessionsOn, SessionSpan>(new SessionsOn(dayBefore), cancellationToken: cancellationToken);
        // Never guessed: the one that failed may be the one whose session still runs. The place's reader has logged which it was
        if (modules.Any(m => m.Failed))
            return CommonErrors.Unexpected;

        var (midnight, nextMidnight) = (MidnightOf(day), MidnightOf(day.AddDays(1)));
        var sessions = modules.SelectMany(m => m.Answers).Where(s => DateInCairo(s.Start) == dayBefore).ToList();
        if (sessions.Any(s => s.End is null))
            return new Beginning(nextMidnight, IsHeldBack: true);
        var lastEnd = sessions.Select(s => s.End.Value).Append(midnight).Max();
        return new Beginning(lastEnd < nextMidnight ? lastEnd : nextMidnight, IsHeldBack: false);
    }

    private static DateOnly DateInCairo(DateTime moment) => DateOnly.FromDateTime(TimeZoneInfo.ConvertTimeFromUtc(moment, Cairo));

    private static DateTime MidnightOf(DateOnly day)
    {
        var midnight = day.ToDateTime(TimeOnly.MinValue);
        // Summer time begins at midnight: that day has none and starts at 1:00, the moment the old offset calls midnight
        var offset = Cairo.GetUtcOffset(Cairo.IsInvalidTime(midnight) ? midnight.AddHours(-1) : midnight);
        return DateTime.SpecifyKind(midnight - offset, DateTimeKind.Utc);
    }
}
