using ClinicHub.Domain.Common;

namespace ClinicHub.Domain.Access;

/// <summary>
/// A clinic's named set of permissions (Access module). The Owner role (<see cref="IsOwner"/>, one
/// per clinic) has every permission implicitly and no <see cref="Permissions"/> rows.
/// </summary>
public class Role : IClinicOwned, IHasTimestamps
{
    public int Id { get; set; }
    public int ClinicId { get; set; }
    public string Name { get; set; }
    public bool IsOwner { get; set; }
    /// <summary>Which ready role it is like (<see cref="RoleLikeness"/>), whatever its name; null = none.</summary>
    public string Like { get; set; }
    public List<RolePermission> Permissions { get; set; } = [];
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}

/// <summary>
/// One permission key of a role (a key of the Access module's <c>Permissions</c> catalog). Not
/// clinic-owned: it is only reached through its (filtered) role, so there is deliberately no DbSet.
/// </summary>
public class RolePermission
{
    public int RoleId { get; set; }
    public string Permission { get; set; }
}

/// <summary>
/// A role given to a staff member. Composite FKs with <see cref="ClinicId"/> make the database reject
/// a role of another clinic.
/// </summary>
public class StaffRole : IClinicOwned
{
    public int StaffId { get; set; }
    public int RoleId { get; set; }
    public int ClinicId { get; set; }
    public Staff Staff { get; set; }
    public Role Role { get; set; }
}

/// <summary>The ready roles a role can be like: what a feature suggests is read from this, never from the role's name.</summary>
public static class RoleLikeness
{
    public const string Owner = "owner";
    public const string Manager = "manager";
    public const string Doctor = "doctor";
    public const string Secretary = "secretary";
    public const string Assistant = "assistant";
}
