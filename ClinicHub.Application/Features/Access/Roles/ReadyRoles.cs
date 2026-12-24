using ClinicHub.Application.Common.Abstractions;
using ClinicHub.Application.Features.Access.Contract;
using ClinicHub.Domain.Access;

namespace ClinicHub.Application.Features.Access.Roles;

/// <inheritdoc />
internal sealed class ReadyRoles(IAppDbContext db) : IReadyRoles
{
    public async Task<ReadyRolesMade> MakeAsync(bool isTrial, bool ownerSeesPatients, CancellationToken cancellationToken = default)
    {
        // The current clinic's (filled on insert)
        var roles = DefaultRoles.Of(isTrial).Select(t => new Role
        {
            Name = t.Name,
            IsOwner = t.Permissions is null,
            Like = ReadyJobs.LikeOfNew(t.Name, isTrial),
            Permissions = (t.Permissions ?? []).Select(p => new RolePermission { Permission = p }).ToList(),
        }).ToList();
        db.Roles.AddRange(roles);
        await db.SaveChangesAsync(cancellationToken);
        return new ReadyRolesMade(roles.Where(r => r.IsOwner || ownerSeesPatients && r.Name == DefaultRoles.Doctor).Select(r => r.Id).ToList());
    }
}
