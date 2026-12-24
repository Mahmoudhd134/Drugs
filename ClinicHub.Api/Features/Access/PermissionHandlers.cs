using ClinicHub.Api.Shared;
using ClinicHub.Application.Common.Abstractions;
using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Access.Contract;
using Microsoft.AspNetCore.Authorization;

namespace ClinicHub.Api.Features.Access;

public sealed class PermissionHandler(IPermissionService permissions) : AuthorizationHandler<PermissionRequirement>
{
    protected override async Task HandleRequirementAsync(AuthorizationHandlerContext context, PermissionRequirement requirement)
    {
        if ((await permissions.GetAsync()).Has(requirement.Permission))
            context.Succeed(requirement);
        else
            context.Fail(new AccessFailureReason(this, CommonErrors.Forbidden));
    }
}

/// <summary>
/// Part of the <c>ClinicContext</c> policy, so it runs on every clinic request:
/// the staff member and the clinic must still be active (<c>noAccess</c> / <c>clinicSuspended</c>).
/// </summary>
public sealed class ClinicAccessRequirement : IAuthorizationRequirement;

public sealed class ClinicAccessHandler(IPermissionService permissions, ICurrentUser currentUser)
    : AuthorizationHandler<ClinicAccessRequirement>
{
    protected override async Task HandleRequirementAsync(AuthorizationHandlerContext context, ClinicAccessRequirement requirement)
    {
        // Not a clinic token: the policy's claim requirements already fail (plain 403 forbidden)
        if (!currentUser.IsClinic)
            return;
        if (await permissions.CheckClinicAccessAsync() is { } error)
            context.Fail(new AccessFailureReason(this, error));
        else
            context.Succeed(requirement);
    }
}
