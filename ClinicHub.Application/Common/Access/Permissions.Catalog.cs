namespace ClinicHub.Application.Common.Access;

public static partial class Permissions
{
    [PermissionModule("catalog"), PartOf(Feature.Base)]
    public static class Drugs
    {
        /// <summary>Drugs list and search (also the drug picker).</summary>
        public const string List = "drugs.list";
        /// <summary>Open one drug, see which protocols use it.</summary>
        [Requires(List)] public const string Details = "drugs.details";
        [Requires(List)] public const string Create = "drugs.create";
        [Requires(Details)] public const string Update = "drugs.update";
        /// <summary>Needs the details to warn about the protocols using the drug.</summary>
        [Requires(Details)] public const string Delete = "drugs.delete";
    }

    [PermissionModule("catalog"), PartOf(Feature.Base)]
    public static class Protocols
    {
        /// <summary>Protocols list and search (also the protocol picker).</summary>
        public const string List = "protocols.list";
        /// <summary>Open one protocol.</summary>
        [Requires(List)] public const string Details = "protocols.details";
        /// <summary>Needs the drug list to pick the protocol's drugs.</summary>
        [Requires(List, Drugs.List)] public const string Create = "protocols.create";
        /// <summary>Name, drugs, order and dosing.</summary>
        [Requires(Details, Drugs.List)] public const string Update = "protocols.update";
        [Requires(List)] public const string Delete = "protocols.delete";
    }
}
