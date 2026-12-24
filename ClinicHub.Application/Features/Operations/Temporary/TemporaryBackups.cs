using ClinicHub.Application.Features.Operations.Contract;

namespace ClinicHub.Application.Features.Operations.Temporary;

/// <summary>The answer until the mechanism exists; replacing it is one registration.</summary>
internal sealed class TemporaryBackups : IBackups
{
    public Task<DateTime?> LastAsync(CancellationToken cancellationToken = default) =>
        throw new NotImplementedException();
}
