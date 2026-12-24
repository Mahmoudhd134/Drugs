using ClinicHub.Application.Common.Access;
using ClinicHub.Application.Features.Access.Authorization;

namespace ClinicHub.Application.Features.Access.Contract;

/// <summary>The caller's permissions in the request's clinic: the clinic's own keys only, expanded (Owner = every one of them).</summary>
public sealed record PermissionSet
{
    public static readonly PermissionSet None = new(new HashSet<string>(), false);
    /// <summary>Every permission of an ordinary clinic.</summary>
    public static readonly PermissionSet All = new(ClinicPermissions.Of(isTrial: false), true);
    /// <summary>Every permission of a trial clinic.</summary>
    public static readonly PermissionSet AllInTrial = new(ClinicPermissions.Of(isTrial: true), true);

    private PermissionSet(IReadOnlySet<string> keys, bool isAll)
    {
        Keys = keys;
        IsAll = isAll;
    }

    /// <summary>
    /// The union of role permissions plus what they require (<see cref="RequiresAttribute"/>), so e.g.
    /// <c>drugs.update</c> also grants <c>drugs.details</c>; keys the clinic doesn't have are dropped
    /// (<see cref="ClinicPermissions"/>; also those no longer in the catalog).
    /// </summary>
    public static PermissionSet Of(IEnumerable<string> keys, bool isTrial = false) =>
        new(PermissionCatalog.WithRequirements(keys).Where(ClinicPermissions.Of(isTrial).Contains).ToHashSet(), false);

    /// <summary>Every permission of the clinic (Owner, or the super admin in the template clinic).</summary>
    public bool IsAll { get; }

    public IReadOnlySet<string> Keys { get; }

    public bool Has(string permission) => Keys.Contains(permission);
    public bool HasAll(params string[] permissions) => permissions.All(Has);
    public bool HasAny(params string[] permissions) => permissions.Any(Has);

    /// <summary>The keys in catalog order (for <c>/me</c>).</summary>
    public List<string> ToList() => PermissionCatalog.All.Select(p => p.Key).Where(Has).ToList();
}
