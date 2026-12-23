using ClinicHub.Application.Features.Access.Contract;

namespace ClinicHub.Application.Features.Access.Authorization;

/// <summary>Asks, in this order: the clinic, the account, the release, the feature, the permission.</summary>
internal sealed class ActCheck : IActCheck
{
    public Task<ActAnswer> CheckAsync(Act act, CancellationToken cancellationToken = default) =>
        throw new NotImplementedException();
}
