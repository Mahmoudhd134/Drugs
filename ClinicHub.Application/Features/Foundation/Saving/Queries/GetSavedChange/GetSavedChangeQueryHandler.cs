using ClinicHub.Application.Common.Messaging;
using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Foundation.Contract;

namespace ClinicHub.Application.Features.Foundation.Saving.Queries.GetSavedChange;

internal sealed class GetSavedChangeQueryHandler(ISavedChanges saved) : IQueryHandler<GetSavedChangeQuery, SavedChangeDto>
{
    public async Task<Result<SavedChangeDto>> Handle(GetSavedChangeQuery query, CancellationToken cancellationToken) =>
        new SavedChangeDto(await saved.WasSavedAsync(query.Operation, cancellationToken));
}
