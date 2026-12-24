using ClinicHub.Application.Common.Messaging;
using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Foundation.Contract;

namespace ClinicHub.Application.Features.Foundation.Days.Queries.GetClinicDay;

internal sealed class GetClinicDayQueryHandler(IClinicDay day, TimeProvider clock) : IQueryHandler<GetClinicDayQuery, ClinicDayDto>
{
    public async Task<Result<ClinicDayDto>> Handle(GetClinicDayQuery query, CancellationToken cancellationToken)
    {
        // One moment for both, so the day is always that of the time beside it
        var now = clock.GetUtcNow().UtcDateTime;
        var today = await day.DayOfAsync(now, cancellationToken);
        return today.IsSuccess ? new ClinicDayDto(today.Data, now) : today.Error;
    }
}
