namespace ClinicHub.Application.Common.Access;

/// <summary>
/// Every permission, one per action, named <c>resource.action</c> (HLD 6): one nested class per resource with
/// <see cref="PermissionModuleAttribute"/>, in one file per module (<c>Permissions.&lt;Module&gt;.cs</c>). These constants
/// are the single source of truth: <see cref="Authorization.PermissionCatalog"/> is built from them, so adding a
/// permission is one constant (plus its labels under <c>permissions.*</c> in the SPA locales). Put the
/// permissions it needs in <see cref="RequiresAttribute"/> and its feature in <see cref="PartOfAttribute"/>. Being here gives it
/// to nobody (<see cref="Features.Access.Authorization.ClinicPermissions"/>).
/// Keep in sync with ClinicHub.Web/src/features/access/permissions.ts and its files per module.
/// </summary>
public static partial class Permissions
{
    /// <summary>
    /// Every resource class, in the order of the catalog (the API's list and the role editor). Written out because
    /// reflection gives no order across the files of a partial class; the app refuses to start when one is missing.
    /// </summary>
    internal static readonly IReadOnlyList<Type> Resources =
    [
        typeof(Drugs),
        typeof(Protocols),
        typeof(Prescriptions),
        typeof(Patients),
        typeof(Files),
        typeof(Visits),
        typeof(Bookings),
        typeof(Clinic),
        typeof(Staff),
    ];
}
