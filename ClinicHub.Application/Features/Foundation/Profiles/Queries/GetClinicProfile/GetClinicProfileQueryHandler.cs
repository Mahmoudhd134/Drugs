using ClinicHub.Application.Common.Messaging;
using ClinicHub.Application.Common.Results;

namespace ClinicHub.Application.Features.Foundation.Profiles.Queries.GetClinicProfile;

internal sealed class GetClinicProfileQueryHandler : IQueryHandler<GetClinicProfileQuery, ClinicProfileDto>
{
    public Task<Result<ClinicProfileDto>> Handle(GetClinicProfileQuery query, CancellationToken cancellationToken) => throw new NotImplementedException();
}
