using ClinicHub.Application.Common.Access;

namespace ClinicHub.Application.Features.Access.Authorization;

/// <summary>
/// "Every permission" of a clinic. A registered permission reaches nobody by being registered: an ordinary clinic has the
/// ones named in <see cref="Ordinary"/>, whoever holds "all" there (the Owner, the super admin in the template clinic)
/// included. A trial clinic has every registered one.
/// </summary>
public static class ClinicPermissions
{
    /// <summary>By name on purpose: a new permission never joins them by itself.</summary>
    public static readonly IReadOnlyList<string> Ordinary =
    [
        Permissions.Drugs.List,
        Permissions.Drugs.Details,
        Permissions.Drugs.Create,
        Permissions.Drugs.Update,
        Permissions.Drugs.Delete,
        Permissions.Protocols.List,
        Permissions.Protocols.Details,
        Permissions.Protocols.Create,
        Permissions.Protocols.Update,
        Permissions.Protocols.Delete,
        Permissions.Prescriptions.Create,
    ];

    private static readonly IReadOnlySet<string> OrdinaryKeys = Ordinary.ToHashSet();

    /// <summary>The clinic's permissions.</summary>
    public static IReadOnlySet<string> Of(bool isTrial) => isTrial ? PermissionCatalog.Keys : OrdinaryKeys;
}
