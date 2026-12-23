namespace ClinicHub.Application.Features.Access;

public static partial class Permissions
{
    [PermissionModule("prescription")]
    public static class Prescriptions
    {
        /// <summary>The prescription page; picking needs the drug list (the protocol picker also needs protocols.list).</summary>
        [Requires(Drugs.List)] public const string Create = "prescriptions.create";
    }
}
