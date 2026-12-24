namespace ClinicHub.Application.Common.Access;

public static partial class Permissions
{
    [PermissionModule("prescription"), PartOf(Feature.Base)]
    public static class Prescriptions
    {
        /// <summary>The prescription page; picking needs the drug list (the protocol picker also needs protocols.list).</summary>
        [Requires(Drugs.List)] public const string Create = "prescriptions.create";
        /// <summary>See a prescription and print it again.</summary>
        public const string Reprint = "prescriptions.reprint";
        /// <summary>Write lab requests, reports, sick leaves and referrals.</summary>
        public const string OtherPapers = "prescriptions.otherPapers";
    }
}
