using ClinicHub.Application.Common.Messaging;
using ClinicHub.Application.Common.Results;

namespace ClinicHub.Application.Features.Foundation.Saving.Queries.GetSavedChange;

internal sealed class GetSavedChangeQueryHandler : IQueryHandler<GetSavedChangeQuery, SavedChangeDto>
{
    public Task<Result<SavedChangeDto>> Handle(GetSavedChangeQuery query, CancellationToken cancellationToken) => throw new NotImplementedException();
}
