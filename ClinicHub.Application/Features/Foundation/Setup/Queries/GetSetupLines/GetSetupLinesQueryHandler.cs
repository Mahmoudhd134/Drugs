using System.Text.Json;
using ClinicHub.Application.Common.Access;
using ClinicHub.Application.Common.Messaging;
using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Foundation.Contract;

namespace ClinicHub.Application.Features.Foundation.Setup.Queries.GetSetupLines;

internal sealed class GetSetupLinesQueryHandler(IPlaceReader places) : IQueryHandler<GetSetupLinesQuery, IReadOnlyList<SetupLineDto>>
{
    private static readonly Dictionary<string, Part> Named = Enum.GetValues<Part>().ToDictionary(NameOf);

    public async Task<Result<IReadOnlyList<SetupLineDto>>> Handle(GetSetupLinesQuery query, CancellationToken cancellationToken)
    {
        Part? only = null;
        if (query.Only is not null)
        {
            if (!Named.TryGetValue(query.Only, out var line))
                return Result<IReadOnlyList<SetupLineDto>>.Success([]);
            only = line;
        }
        var lines = await places.ReadAsync<ISetupLine, NoQuestion, SetupLineState>(NoQuestion.Value, only, cancellationToken);
        return Result<IReadOnlyList<SetupLineDto>>.Success([.. lines.Select(l => new SetupLineDto(NameOf(l.Line), l.Answers, l.Failed))]);
    }

    private static string NameOf(Part part) => JsonNamingPolicy.CamelCase.ConvertName(part.ToString());
}
