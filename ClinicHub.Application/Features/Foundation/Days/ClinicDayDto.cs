namespace ClinicHub.Application.Features.Foundation.Days;

/// <param name="Today">The clinic's day.</param>
/// <param name="Now">UTC.</param>
public sealed record ClinicDayDto(DateOnly Today, DateTime Now);
