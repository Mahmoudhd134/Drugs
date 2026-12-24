using ClinicHub.Application.Common.Results;

namespace ClinicHub.Application.Features.Foundation.Contract;

/// <summary>The clinic's day: a date without a time. For now: Cairo's date now, from <see cref="TimeProvider"/>.</summary>
public interface IClinicDay
{
    Task<Result<DateOnly>> TodayAsync(CancellationToken cancellationToken = default);
}
