using System.Reflection;
using System.Text.Json.Serialization;
using System.Text.RegularExpressions;
using ClinicHub.Application.Common.Access;

namespace ClinicHub.Application.Features.Access.Authorization;

/// <param name="Key">e.g. <c>drugs.update</c></param>
/// <param name="Module">e.g. <c>catalog</c> (<see cref="PermissionModuleAttribute"/>)</param>
/// <param name="Resource">e.g. <c>drugs</c></param>
/// <param name="Action">e.g. <c>update</c></param>
/// <param name="Requires">Permissions this one needs to be useful (direct ones only).</param>
public sealed record PermissionDefinition(string Key, string Module, string Resource, string Action,
    IReadOnlyList<string> Requires)
{
    /// <summary>Its feature; null when nobody wrote one (a unit test refuses that). Not part of the API's answer.</summary>
    [JsonIgnore]
    public Feature? Feature { get; init; }
    /// <summary>Does it read what a doctor wrote about a patient? Null when nobody said: the running catalog refuses that (<see cref="PermissionCatalog.Complete"/>).</summary>
    [JsonIgnore]
    public bool? ReadsMedicalContent { get; init; }
    /// <summary>What whoever gives it is warned about; null = nothing.</summary>
    [JsonIgnore]
    public Revealed? Reveals { get; init; }
}

/// <summary>
/// The permission catalog, read once from the constants in <see cref="Permissions"/> (resources in the
/// order of <see cref="Permissions.Resources"/>, each one's keys in declaration order) and validated: keys are unique <c>resource.action</c>, each resource class has a module and
/// only holds its own resource's keys, every requirement is a known key, and every key says whether it reads medical content.
/// </summary>
public static partial class PermissionCatalog
{
    public static readonly IReadOnlyList<PermissionDefinition> All = Complete(Build(typeof(Permissions), Permissions.Resources));

    private static readonly Dictionary<string, PermissionDefinition> ByKey = All.ToDictionary(p => p.Key);

    /// <summary>Every registered key; what a clinic has of them: <see cref="ClinicPermissions"/>.</summary>
    public static readonly IReadOnlySet<string> Keys = ByKey.Keys.ToHashSet();

    public static bool IsKnown(string key) => key is not null && ByKey.ContainsKey(key);

    /// <summary>The catalog grouped by resource, in catalog order (the role editor's sections).</summary>
    public static IReadOnlyList<IGrouping<string, PermissionDefinition>> ByResource() =>
        All.GroupBy(p => p.Resource).ToList();

    /// <summary>The known keys plus everything they need, transitively (unknown keys are dropped).</summary>
    public static IReadOnlySet<string> WithRequirements(IEnumerable<string> keys)
    {
        var result = new HashSet<string>();
        var pending = new Stack<string>(keys.Where(IsKnown));
        while (pending.TryPop(out var key))
            if (result.Add(key))
                foreach (var required in ByKey[key].Requires)
                    pending.Push(required);
        return result;
    }

    [GeneratedRegex(@"^[a-z][a-zA-Z]*\.[a-z][a-zA-Z]*$")]
    private static partial Regex KeyFormat();

    /// <summary>
    /// Reads and validates the catalog declared by <paramref name="permissions"/> (its public nested classes, one per
    /// resource); throws on a bad declaration, so the app refuses to start. Internal (not private) for the unit tests,
    /// which feed it bad declarations.
    /// </summary>
    /// <param name="permissions">The class that holds the resource classes.</param>
    /// <param name="resources">Its resource classes in catalog order, each exactly once; null = as reflection returns them.</param>
    internal static List<PermissionDefinition> Build(Type permissions, IReadOnlyList<Type> resources = null)
    {
        var declared = permissions.GetNestedTypes(BindingFlags.Public);
        resources ??= declared;
        foreach (var type in declared.Where(t => resources.Count(r => r == t) != 1))
            throw new InvalidOperationException($"{permissions.Name}.{type.Name} must be listed once in {permissions.Name}.Resources.");

        var definitions = resources
            .SelectMany(type =>
            {
                var module = type.GetCustomAttribute<PermissionModuleAttribute>()?.Module;
                if (string.IsNullOrWhiteSpace(module))
                    throw new InvalidOperationException($"{permissions.Name}.{type.Name} has no [PermissionModule].");
                // Drugs → drugs: a class only holds its own resource's keys
                var resource = char.ToLowerInvariant(type.Name[0]) + type.Name[1..];
                return type.GetFields(BindingFlags.Public | BindingFlags.Static)
                    .Where(f => f.IsLiteral && f.FieldType == typeof(string))
                    .Select(f => (Key: (string)f.GetRawConstantValue(), Module: module, Resource: resource,
                        Requires: f.GetCustomAttribute<RequiresAttribute>()?.Permissions ?? [],
                        Feature: (f.GetCustomAttribute<PartOfAttribute>() ?? type.GetCustomAttribute<PartOfAttribute>())?.Feature,
                        Medical: f.GetCustomAttribute<MedicalContentAttribute>()?.Reads,
                        Reveals: f.GetCustomAttribute<RevealsAttribute>()?.What));
            })
            .Select(x =>
            {
                if (!KeyFormat().IsMatch(x.Key))
                    throw new InvalidOperationException($"Permission '{x.Key}' must be named resource.action.");
                var dot = x.Key.IndexOf('.');
                if (x.Key[..dot] != x.Resource)
                    throw new InvalidOperationException($"Permission '{x.Key}' must start with '{x.Resource}.' (its class).");
                return new PermissionDefinition(x.Key, x.Module, x.Resource, x.Key[(dot + 1)..], x.Requires) { Feature = x.Feature, ReadsMedicalContent = x.Medical, Reveals = x.Reveals };
            })
            .ToList();

        var keys = new HashSet<string>();
        foreach (var definition in definitions.Where(d => !keys.Add(d.Key)))
            throw new InvalidOperationException($"Permission '{definition.Key}' is declared twice.");
        foreach (var definition in definitions)
            foreach (var required in definition.Requires.Where(r => !keys.Contains(r) || r == definition.Key))
                throw new InvalidOperationException(
                    $"The module '{definition.Module}': permission '{definition.Key}' requires '{required}', {(required == definition.Key ? "itself" : "which nobody registered")}.");
        return definitions;
    }

    /// <summary>
    /// Refuses a permission that doesn't say whether it reads medical content (<see cref="MedicalContentAttribute"/>): there is no answer by default.
    /// </summary>
    internal static IReadOnlyList<PermissionDefinition> Complete(IReadOnlyList<PermissionDefinition> definitions)
    {
        if (definitions.FirstOrDefault(d => d.ReadsMedicalContent is null) is { } silent)
            throw new InvalidOperationException(
                $"The module '{silent.Module}': permission '{silent.Key}' doesn't say whether it reads medical content ([MedicalContent]).");
        return definitions;
    }
}
