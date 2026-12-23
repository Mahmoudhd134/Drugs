using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Foundation.Contract;

namespace ClinicHub.Application.Features.Foundation.Temporary;

/// <summary>The answer until the mechanism exists; replacing it is one registration.</summary>
internal sealed class TemporaryWaitingForYou : IWaitingForYou
{
    public Task<Result> AddAsync(WaitingItem item, CancellationToken cancellationToken = default) =>
        throw new NotImplementedException();

    public Task<Result> SettleAsync(string subject, CancellationToken cancellationToken = default) =>
        throw new NotImplementedException();
}
