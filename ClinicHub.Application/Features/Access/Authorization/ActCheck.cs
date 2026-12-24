using ClinicHub.Application.Common.Abstractions;
using ClinicHub.Application.Common.Access;
using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Access.Contract;
using ClinicHub.Application.Features.Foundation.Contract;
using ClinicHub.Domain.Platform;

namespace ClinicHub.Application.Features.Access.Authorization;

/// <summary>Asks, in this order: the clinic, the account, the release, the feature, the permission.</summary>
internal sealed class ActCheck(ICurrentUser currentUser, ISystemCaller system, IClinicContext clinic, IAccessCache cache,
    IPermissionService permissions, IReleases releases, IOpenFeatures features) : IActCheck
{
    public async Task<ActAnswer> CheckAsync(Act act, CancellationToken cancellationToken = default)
    {
        // The platform team works from outside the clinic: its state, releases and features don't stop them
        if (act.Who is ActWho.PlatformTeam && await IsPlatformTeamAsync(cancellationToken))
            return new ActAnswer(ActVerdict.Yes);

        var access = system.IsSystem ? await CheckClinicOfSystemAsync(cancellationToken) : await permissions.CheckClinicAccessAsync(cancellationToken);
        if (access == AccessErrors.ClinicSuspended)
            return No(ActRefusal.Clinic);
        if (access == AccessErrors.NoAccess)
            return No(ActRefusal.Account);
        if (act.Part is not { } part || !await releases.IsReleasedAsync(part, cancellationToken))
            return No(ActRefusal.Release);
        if (!await PassesFeatureAsync(act, cancellationToken))
            return No(ActRefusal.Feature);

        // It holds no permission: the act itself says whether the system may
        if (system.IsSystem)
            return access is null && (act.SystemToo || act.Who is ActWho.TheSystem) ? new ActAnswer(ActVerdict.Yes) : No(ActRefusal.Permission);

        var held = await permissions.GetAsync(cancellationToken);
        // What is left of access: a caller who is in no clinic
        if (access is not null || !Allows(act.Who, held))
            return No(ActRefusal.Permission);
        return new ActAnswer(act.Own is null || held.Has(act.Own.LiftedBy) ? ActVerdict.Yes : ActVerdict.YesOwnOnly);
    }

    private static ActAnswer No(ActRefusal refusal) => new(ActVerdict.No, refusal);

    /// <summary>The clinic its work entered, asked each time: one scope may go from clinic to clinic.</summary>
    private async Task<Error> CheckClinicOfSystemAsync(CancellationToken cancellationToken)
    {
        if (clinic.ClinicId is not { } clinicId)
            return CommonErrors.Forbidden;
        var access = await cache.GetClinicAsync(clinicId, cancellationToken);
        if (access is null || access.IsDeleted)
            return AccessErrors.NoAccess;
        return access.Status == ClinicStatus.Active ? null : AccessErrors.ClinicSuspended;
    }

    /// <summary>For now the super admin is every level.</summary>
    private async Task<bool> IsPlatformTeamAsync(CancellationToken cancellationToken) =>
        currentUser is { IsPlatform: true, UserId: { } userId }
        && await cache.GetUserAsync(userId, cancellationToken) is { IsSuperAdmin: true };

    /// <summary>A closed feature stops only what starts something new, and never the owner as the owner.</summary>
    private async Task<bool> PassesFeatureAsync(Act act, CancellationToken cancellationToken) =>
        act.Feature is { } feature
        && (!feature.IsSold()
            || act.WhenClosed is ActKind.ReadOld or ActKind.FinishBegun
            || act.Who is ActWho.OwnerAsOwner
            || await features.IsOpenAsync(feature, cancellationToken));

    private static bool Allows(ActWho who, PermissionSet held) => who switch
    {
        ActWho.Holds holds => held.Has(holds.Permission),
        ActWho.HoldsAny any => any.Permissions.Any(held.Has),
        ActWho.EveryStaffMember => true,
        // The role, not its permissions: a role that holds every one of them is still not "all"
        ActWho.OwnerAsOwner => held.IsAll,
        // A link's holder has no way in yet, and the platform team was answered first
        _ => false,
    };
}
