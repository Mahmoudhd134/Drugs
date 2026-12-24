using ClinicHub.Application.Common.Messaging;
using ClinicHub.Application.Common.Results;

namespace ClinicHub.Application.Features.Foundation.Days.Queries.GetClinicDay;

internal sealed class GetClinicDayQueryHandler : IQueryHandler<GetClinicDayQuery, ClinicDayDto>
{
    public Task<Result<ClinicDayDto>> Handle(GetClinicDayQuery query, CancellationToken cancellationToken) => throw new NotImplementedException();
}
