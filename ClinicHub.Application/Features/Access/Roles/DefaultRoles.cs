using ClinicHub.Application.Common.Access;
using ClinicHub.Application.Features.Access.Authorization;

namespace ClinicHub.Application.Features.Access.Roles;

/// <summary>
/// The roles a clinic starts with (HLD 6): names and permissions only. Used by clinic provisioning
/// (<c>DefaultRolesSeeder</c> creates them). Role names are clinic data (not translated), like drug names.
/// </summary>
public static class DefaultRoles
{
    public const string Owner = "Owner";
    public const string Manager = "Manager";
    public const string Doctor = "Doctor";
    public const string Secretary = "Secretary";
    public const string Assistant = "Assistant";

    /// <summary>
    /// How the SPA shows the Owner role (its only translated name: English, Arabic; M1.6.0). No other role may be
    /// named like one of them (<see cref="RoleRules.IsOwnerLabel"/>), so two roles never look the same.
    /// </summary>
    public static readonly IReadOnlyList<string> OwnerLabels = [Owner, "المالك"];

    private static readonly string[] AssistantDenied = [Permissions.Drugs.Delete, Permissions.Protocols.Delete];

    /// <summary>An ordinary clinic's. Name → permissions; null = the Owner role (every permission of the clinic, no rows).</summary>
    public static readonly IReadOnlyList<(string Name, IReadOnlyList<string> Permissions)> Templates =
    [
        (Owner, null),
        (Doctor, ClinicPermissions.Ordinary),
        (Assistant, ClinicPermissions.Ordinary.Except(AssistantDenied).ToList()),
    ];

    /// <summary>A trial clinic's: each role but the Owner holds the keys of the base words suggested for it (<see cref="PermissionWords"/>), and none of a sold feature.</summary>
    public static readonly IReadOnlyList<(string Name, IReadOnlyList<string> Permissions)> TrialTemplates =
    [
        (Owner, null),
        (Manager, SuggestedFor(Manager)),
        (Doctor, SuggestedFor(Doctor)),
        (Secretary, SuggestedFor(Secretary)),
        (Assistant, SuggestedFor(Assistant)),
    ];

    public static IReadOnlyList<(string Name, IReadOnlyList<string> Permissions)> Of(bool isTrial) => isTrial ? TrialTemplates : Templates;

    private static List<string> SuggestedFor(string role)
    {
        var ofTheBase = PermissionCatalog.All.Where(p => p.Feature == Feature.Base).Select(p => p.Key).ToHashSet();
        return PermissionWords.All.Where(w => w.SuggestedFor.Contains(role)).SelectMany(w => w.Keys).Where(ofTheBase.Contains).ToList();
    }
}
