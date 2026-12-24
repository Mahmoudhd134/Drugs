using ClinicHub.Application.Common.Messaging;
using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Foundation.Contract;
using ClinicHub.Application.Features.Platform.Contract;

namespace ClinicHub.Application.Features.Foundation.Profiles.Queries.GetClinicProfile;

internal sealed class GetClinicProfileQueryHandler(ICurrentClinic clinic, IClinicProfile details, ISavedChanges saved)
    : IQueryHandler<GetClinicProfileQuery, ClinicProfileDto>
{
    public Task<Result<ClinicProfileDto>> Handle(GetClinicProfileQuery query, CancellationToken cancellationToken) =>
        ClinicDetails.ReadPageAsync(clinic, details, saved, cancellationToken);
}
