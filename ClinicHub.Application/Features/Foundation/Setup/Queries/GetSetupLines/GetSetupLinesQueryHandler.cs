using ClinicHub.Application.Common.Messaging;
using ClinicHub.Application.Common.Results;

namespace ClinicHub.Application.Features.Foundation.Setup.Queries.GetSetupLines;

internal sealed class GetSetupLinesQueryHandler : IQueryHandler<GetSetupLinesQuery, IReadOnlyList<SetupLineDto>>
{
    public Task<Result<IReadOnlyList<SetupLineDto>>> Handle(GetSetupLinesQuery query, CancellationToken cancellationToken) => throw new NotImplementedException();
}
