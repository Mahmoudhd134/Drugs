namespace ClinicHub.Application.Common.Access;

public static partial class Permissions
{
    [PermissionModule("catalog"), PartOf(Feature.Base)]
    public static class Drugs
    {
        /// <summary>Drugs list and search (also the drug picker).</summary>
        [MedicalContent(false)] public const string List = "drugs.list";
        /// <summary>Open one drug, see which protocols use it.</summary>
        [MedicalContent(false), Requires(List)] public const string Details = "drugs.details";
        [MedicalContent(false), Requires(List)] public const string Create = "drugs.create";
        [MedicalContent(false), Requires(Details)] public const string Update = "drugs.update";
        /// <summary>Needs the details to warn about the protocols using the drug.</summary>
        [MedicalContent(false), Requires(Details)] public const string Delete = "drugs.delete";
    }

    [PermissionModule("catalog"), PartOf(Feature.Base)]
    public static class Protocols
    {
        /// <summary>Protocols list and search (also the protocol picker).</summary>
        [MedicalContent(false)] public const string List = "protocols.list";
        /// <summary>Open one protocol.</summary>
        [MedicalContent(false), Requires(List)] public const string Details = "protocols.details";
        /// <summary>Needs the drug list to pick the protocol's drugs.</summary>
        [MedicalContent(false), Requires(List, Drugs.List)] public const string Create = "protocols.create";
        /// <summary>Name, drugs, order and dosing.</summary>
        [MedicalContent(false), Requires(Details, Drugs.List)] public const string Update = "protocols.update";
        [MedicalContent(false), Requires(List)] public const string Delete = "protocols.delete";
    }
}
