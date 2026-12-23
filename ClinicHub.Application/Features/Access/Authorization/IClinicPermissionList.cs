using ClinicHub.Application.Common.Abstractions;

namespace ClinicHub.Application.Features.Access.Authorization;

/// <summary>The current clinic's own permissions (<see cref="ClinicPermissions"/>): what its roles may hold and show.</summary>
internal interface IClinicPermissionList
{
    Task<IReadOnlySet<string>> GetAsync(CancellationToken cancellationToken = default);
}

/// <inheritdoc />
internal sealed class ClinicPermissionList(IClinicContext clinic, IAccessCache cache) : IClinicPermissionList
{
    public async Task<IReadOnlySet<string>> GetAsync(CancellationToken cancellationToken = default) =>
        ClinicPermissions.Of(clinic.ClinicId is { } id && await cache.GetClinicAsync(id, cancellationToken) is { IsTrial: true });
}
