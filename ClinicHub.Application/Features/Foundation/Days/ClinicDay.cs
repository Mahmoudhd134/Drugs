using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Foundation.Contract;
using ClinicHub.Application.Features.Foundation.Temporary;
using ClinicHub.Application.Features.Platform.Contract;

namespace ClinicHub.Application.Features.Foundation.Days;

/// <inheritdoc />
internal sealed class ClinicDay(ICurrentClinic clinic, TimeProvider clock) : IClinicDay
{
    private static readonly TimeZoneInfo Cairo = TimeZoneInfo.FindSystemTimeZoneById("Africa/Cairo");

    public Task<Result<DateOnly>> TodayAsync(CancellationToken cancellationToken = default) =>
        DayOfAsync(clock.GetUtcNow().UtcDateTime, cancellationToken);

    public async Task<Result<DateOnly>> DayOfAsync(DateTime moment, CancellationToken cancellationToken = default)
    {
        if (!await clinic.IsTrialAsync(cancellationToken))
            return FoundationErrors.NotReleased;
        return DateOnly.FromDateTime(TimeZoneInfo.ConvertTimeFromUtc(moment, Cairo));
    }

    public async Task<Result<DayBounds>> BoundsOfAsync(DateOnly day, CancellationToken cancellationToken = default)
    {
        if (!await clinic.IsTrialAsync(cancellationToken))
            return FoundationErrors.NotReleased;
        return new DayBounds(StartOf(day), StartOf(day.AddDays(1)));
    }

    public async Task<Result<DateTime?>> StartOfAsync(DateOnly day, CancellationToken cancellationToken = default)
    {
        if (!await clinic.IsTrialAsync(cancellationToken))
            return FoundationErrors.NotReleased;
        return StartOf(day);
    }

    private static DateTime StartOf(DateOnly day)
    {
        var midnight = day.ToDateTime(TimeOnly.MinValue);
        // Summer time begins at midnight: that day has none and starts at 1:00, the moment the old offset calls midnight
        var offset = Cairo.GetUtcOffset(Cairo.IsInvalidTime(midnight) ? midnight.AddHours(-1) : midnight);
        return DateTime.SpecifyKind(midnight - offset, DateTimeKind.Utc);
    }
}
