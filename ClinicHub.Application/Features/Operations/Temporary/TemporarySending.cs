using ClinicHub.Application.Features.Operations.Contract;

namespace ClinicHub.Application.Features.Operations.Temporary;

/// <summary>The answer until the mechanism exists; replacing it is one registration.</summary>
internal sealed class TemporarySending : ISending
{
    public Task<SendAnswer> SendAsync(CodeToSend code, CancellationToken cancellationToken = default) =>
        throw new NotImplementedException();

    public Task<SendAnswer> SendAsync(MessageToSend message, CancellationToken cancellationToken = default) =>
        throw new NotImplementedException();
}
