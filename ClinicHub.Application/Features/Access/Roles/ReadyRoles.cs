using ClinicHub.Application.Features.Access.Contract;

namespace ClinicHub.Application.Features.Access.Roles;

/// <inheritdoc />
internal sealed class ReadyRoles : IReadyRoles
{
    public Task<ReadyRolesMade> MakeAsync(bool isTrial, bool ownerSeesPatients, CancellationToken cancellationToken = default) => throw new NotImplementedException();
}
