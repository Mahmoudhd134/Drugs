using ClinicHub.Application.Features.Operations.Contract;

namespace ClinicHub.Application.Features.Operations.Temporary;

/// <summary>The answer until the mechanism exists; replacing it is one registration.</summary>
internal sealed class SavedOutcomes : IOutcomes
{
    public Task ReportAsync(Outcome outcome, CancellationToken cancellationToken = default) =>
        throw new NotImplementedException();
}
