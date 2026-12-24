using ClinicHub.Application.Features.Operations.Contract;

namespace ClinicHub.Application.Features.Operations.Temporary;

/// <summary>The answer until the mechanism exists; replacing it is one registration.</summary>
internal sealed class TemporaryTimedRequests : ITimedRequests
{
    public Task<TimedAnswer> AskAsync(TimedRequest request, CancellationToken cancellationToken = default) =>
        throw new NotImplementedException();

    public Task<TimedAnswer> GetAsync(RequestKey key, CancellationToken cancellationToken = default) =>
        throw new NotImplementedException();
}
