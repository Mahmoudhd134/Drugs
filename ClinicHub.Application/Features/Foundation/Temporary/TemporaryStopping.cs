using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Foundation.Contract;

namespace ClinicHub.Application.Features.Foundation.Temporary;

/// <summary>The answer until the mechanism exists; replacing it is one registration.</summary>
internal sealed class TemporaryStopping : IStopping
{
    public Task<Result<StopAnswer>> AskAsync(string kind, string id, CancellationToken cancellationToken = default) =>
        throw new NotImplementedException();
}
