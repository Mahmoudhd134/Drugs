using ClinicHub.Api.Features.Identity;
using ClinicHub.Application.Features.Access.Authorization;
using Microsoft.AspNetCore.Authorization;

namespace ClinicHub.Api.Shared;

/// <summary>
/// <c>[HasPermission(Permissions.Drugs.Create)]</c> on a controller or action: the caller needs a
/// clinic-context token, active access to that clinic and the permission (403 <c>forbidden</c>
/// otherwise). It implies <see cref="AuthPolicies.ClinicContext"/>, so attributes just stack;
/// several of them = all required.
/// </summary>
[AttributeUsage(AttributeTargets.Class | AttributeTargets.Method, AllowMultiple = true)]
public sealed class HasPermissionAttribute : AuthorizeAttribute, IAuthorizationRequirementData
{
    public HasPermissionAttribute(string permission)
    {
        if (!PermissionCatalog.IsKnown(permission))
            throw new ArgumentException($"Unknown permission '{permission}'.", nameof(permission));
        Permission = permission;
        Policy = AuthPolicies.ClinicContext;
    }

    public string Permission { get; }

    public IEnumerable<IAuthorizationRequirement> GetRequirements() => [new PermissionRequirement(Permission)];
}

public sealed record PermissionRequirement(string Permission) : IAuthorizationRequirement;
