using ClinicHub.Application.Common.Access;

namespace ClinicHub.Application.Features.Access.Authorization;

/// <summary>Is a sold feature open for the current clinic?</summary>
internal interface IOpenFeatures
{
    Task<bool> IsOpenAsync(Feature feature, CancellationToken cancellationToken = default);
}

/// <summary>For now every feature is open.</summary>
internal sealed class EveryFeatureOpen : IOpenFeatures
{
    public Task<bool> IsOpenAsync(Feature feature, CancellationToken cancellationToken = default) => Task.FromResult(true);
}
