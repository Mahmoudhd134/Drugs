using ClinicHub.Application.Features.Access.Authorization;

namespace ClinicHub.Application.Features.Access.Contract;

/// <summary>What makes an act one that nobody may ever do, for whoever takes an act at the start of the application.</summary>
public static class ActFaults
{
    /// <summary>The first fault, as the end of a sentence about the act; null = it is whole.</summary>
    public static string Fault(this Act act) => act switch
    {
        { Who: null } => "isn't said",
        { Feature: null } => "lacks its feature",
        { Part: null } => "lacks its part of the screens",
        { Who: ActWho.Holds holds } => FaultOf([holds.Permission]),
        { Who: ActWho.HoldsAny any } => FaultOf(any.Permissions),
        _ => null,
    };

    private static string FaultOf(IReadOnlyList<string> permissions)
    {
        if (permissions is null or { Count: 0 })
            return "needs one of no permissions";
        foreach (var permission in permissions)
            if (!PermissionCatalog.IsKnown(permission))
                return $"needs '{permission}', which nobody registered";
        return null;
    }
}
