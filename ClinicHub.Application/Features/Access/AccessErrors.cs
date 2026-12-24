using ClinicHub.Application.Common.Results;

namespace ClinicHub.Application.Features.Access;

/// <summary>
/// 403 reasons of the per-request clinic access check (besides <see cref="CommonErrors.Forbidden"/>).
/// Used by the Api's authorization handlers and by login and the clinic picker (where the reason may name the
/// clinic: <see cref="ClinicError"/>).
/// </summary>
public static class AccessErrors
{
    /// <summary>No active staff row in the clinic (also: a login for a phone without access).</summary>
    public static readonly Error NoAccess =
        new("noAccess", "You have no access to this clinic.", ErrorType.Forbidden);

    public static readonly Error ClinicSuspended =
        new("clinicSuspended", "The clinic is suspended.", ErrorType.Forbidden);

    /// <summary>The act belongs to a feature that is closed for the clinic.</summary>
    public static readonly Error FeatureClosed =
        new("featureClosed", "This feature is not open for the clinic.", ErrorType.Forbidden);

    /// <summary>A question of this module asked in a clinic that doesn't have it yet: the foundation's own code and words.</summary>
    public static readonly Error NotReleased =
        new("notReleased", "This part is not released to the clinic yet.", ErrorType.Forbidden);

    /// <summary>The act needs its person's PIN and came without a good proof of it.</summary>
    public static readonly Error PinNotConfirmed =
        new("pinNotConfirmed", "This was not confirmed.", ErrorType.Validation);

    /// <summary>
    /// Login and the clinic picker only (M1.6.0): the user's staff account in an active clinic is deactivated. A
    /// request inside the clinic still answers <see cref="NoAccess"/>.
    /// </summary>
    public static readonly Error StaffInactive =
        new("staffInactive", "Your staff account in this clinic is deactivated.", ErrorType.Forbidden);
}
