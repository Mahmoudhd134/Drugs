using ClinicHub.Application.Common.Abstractions;
using ClinicHub.Application.Common.Access;
using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Access.Contract;
using ClinicHub.Domain.Platform;

namespace ClinicHub.Application.Features.Access.Authorization;

/// <summary>
/// Scoped: computed once per request. The permissions are the union of the staff member's roles,
/// each role's keys cached separately and merged in memory. The Owner role and the super admin in
/// the template clinic get every permission of the clinic
/// (<see cref="ClinicPermissions"/>).
/// </summary>
internal sealed class PermissionService(ICurrentUser currentUser, ISystemCaller system, IClinicContext context, IAccessCache cache) : IPermissionService
{
    private sealed record Check(PermissionSet Permissions, Error Error);

    private static readonly Check NotClinic = new(PermissionSet.None, CommonErrors.Forbidden);
    private static readonly Check NoAccess = new(PermissionSet.None, AccessErrors.NoAccess);
    private static readonly Check Suspended = new(PermissionSet.None, AccessErrors.ClinicSuspended);

    private Task<Check> check;

    public async Task<Error> CheckClinicAccessAsync(CancellationToken cancellationToken = default) =>
        system.IsSystem ? await CheckClinicOfSystemAsync(cancellationToken) : (await GetCheckAsync(cancellationToken)).Error;

    public async Task<PermissionSet> GetAsync(CancellationToken cancellationToken = default) =>
        (await GetCheckAsync(cancellationToken)).Permissions;

    /// <summary>The clinic its work entered, asked each time: one scope may go from clinic to clinic.</summary>
    private async Task<Error> CheckClinicOfSystemAsync(CancellationToken cancellationToken)
    {
        if (context.ClinicId is not { } clinicId)
            return CommonErrors.Forbidden;
        var access = await cache.GetClinicAsync(clinicId, cancellationToken);
        if (access is null || access.IsDeleted)
            return AccessErrors.NoAccess;
        return access.Status == ClinicStatus.Active ? null : AccessErrors.ClinicSuspended;
    }

    // Scoped: one request, not thread safe
    private Task<Check> GetCheckAsync(CancellationToken cancellationToken) =>
        check ??= LoadAsync(cancellationToken);

    private async Task<Check> LoadAsync(CancellationToken cancellationToken)
    {
        if (!currentUser.IsClinic || currentUser.UserId is not { } userId || currentUser.ClinicId is not { } clinicId)
            return NotClinic;

        // No staff row: only the super admin's template context is issued like that
        if (currentUser.StaffId is not { } staffId)
        {
            var user = await cache.GetUserAsync(userId, cancellationToken);
            var clinic = await cache.GetClinicAsync(clinicId, cancellationToken);
            // Deleted → noAccess, never clinicSuspended (that would reveal the clinic); checked first
            if (user is not { IsSuperAdmin: true } || clinic is not { IsTemplate: true } || clinic.IsDeleted)
                return NoAccess;
            return clinic.Status == ClinicStatus.Active ? new Check(AllOf(clinic.IsTrial), null) : Suspended;
        }

        var staff = await cache.GetStaffAsync(staffId, userId, clinicId, cancellationToken);
        // A deleted clinic → noAccess whatever its status (clinicSuspended would reveal it)
        if (staff is null || staff.IsClinicDeleted)
            return NoAccess;
        // The clinic first: the more specific reason when both apply
        if (staff.ClinicStatus != ClinicStatus.Active)
            return Suspended;
        if (!staff.IsActive)
            return NoAccess;
        if (staff.IsOwner)
            return new Check(AllOf(staff.IsTrial), null);

        // One cached entry per role, merged in memory
        var roles = await Task.WhenAll(staff.RoleIds.Select(roleId =>
            cache.GetRolePermissionsAsync(roleId, clinicId, cancellationToken)));
        return new Check(PermissionSet.Of(roles.Where(r => r is not null).SelectMany(r => r.Permissions), staff.IsTrial), null);
    }

    private static PermissionSet AllOf(bool isTrial) => isTrial ? PermissionSet.AllInTrial : PermissionSet.All;
}
