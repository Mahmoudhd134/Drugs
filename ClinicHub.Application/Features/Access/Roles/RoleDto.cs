using ClinicHub.Application.Common.Access;
using ClinicHub.Application.Features.Access.Authorization;
using ClinicHub.Domain.Access;

namespace ClinicHub.Application.Features.Access.Roles;

/// <param name="Permissions">
/// The role's keys in catalog order (stored keys the clinic doesn't have are left out); for the Owner role, which
/// stores none, every permission of the clinic: what it really grants, and so the clinic's own list.
/// </param>
/// <param name="StaffCount">Staff holding the role, active or not (what <c>roleInUse</c> checks).</param>
public record RoleDto(int Id, string Name, bool IsOwner, List<string> Permissions, int StaffCount);

public static class RoleMappings
{
    internal static RoleDto ToRoleDto(int id, string name, bool isOwner, IEnumerable<string> storedKeys, int staffCount,
        IReadOnlySet<string> ofClinic)
    {
        var keys = isOwner ? ofClinic : storedKeys.Where(ofClinic.Contains).ToHashSet();
        return new RoleDto(id, name, isOwner,
            PermissionCatalog.All.Select(p => p.Key).Where(keys.Contains).ToList(), staffCount);
    }

    /// <summary>A loaded role (its <see cref="Role.Permissions"/> included) of a clinic with the permissions <paramref name="ofClinic"/>.</summary>
    internal static RoleDto ToDto(this Role role, int staffCount, IReadOnlySet<string> ofClinic) =>
        ToRoleDto(role.Id, role.Name, role.IsOwner, role.Permissions.Select(p => p.Permission), staffCount, ofClinic);
}
