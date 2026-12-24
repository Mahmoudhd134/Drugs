using System.Reflection;
using ClinicHub.Application.Common.Access;
using ClinicHub.Application.Common.Messaging;
using ClinicHub.Application.Features.Access.Authorization;
using ClinicHub.Application.Features.Access.Contract;
using MediatR;

namespace ClinicHub.UnitTests.Architecture;

/// <summary>
/// What the declarations of permissions and acts must say (docs/features/foundation/tech.md § Acts), checked over the compiled
/// types: every fault as one sentence that names the key or the act and what is missing.
/// </summary>
public static class ActDeclarations
{
    /// <summary>All that MediatR can be sent among <paramref name="types"/>: with an answer, without one, or a stream.</summary>
    public static IReadOnlyList<Type> Requests(IEnumerable<Type> types) =>
        types.Where(t => t is { IsAbstract: false, IsInterface: false } && (typeof(IBaseRequest).IsAssignableFrom(t) || Implements(t, typeof(IStreamRequest<>))))
            .ToList();

    private static bool Implements(Type type, Type definition) => type.GetInterfaces().Any(i => i.IsGenericType && i.GetGenericTypeDefinition() == definition);

    /// <summary>A type as a fault and the written list name it: without the leading <c>ClinicHub.</c>.</summary>
    public static string Name(Type type) => type.FullName!.StartsWith("ClinicHub.", StringComparison.Ordinal) ? type.FullName["ClinicHub.".Length..] : type.FullName;

    /// <summary>A key registered twice, in no feature, or that doesn't say whether it reads medical content.</summary>
    public static IReadOnlyList<string> OfKeys(IReadOnlyCollection<PermissionDefinition> keys) =>
    [
        .. keys.CountBy(k => k.Key).Where(k => k.Value > 1).Select(k => $"{k.Key}: registered twice"),
        .. keys.Where(k => k.Feature is not { } feature || !Enum.IsDefined(feature)).Select(k => $"{k.Key}: lacks its feature"),
        .. keys.Where(k => k.ReadsMedicalContent is null).Select(k => $"{k.Key}: the module {k.Module} doesn't say whether it reads medical content"),
    ];

    /// <param name="keys">The registered keys.</param>
    /// <param name="withoutAct">The names of the older requests that declare no act: sorted, and each still one of them.</param>
    public static IReadOnlyList<string> OfRequests(IEnumerable<Type> requests, IReadOnlyCollection<PermissionDefinition> keys, IReadOnlyList<string> withoutAct)
    {
        var problems = new List<string>();
        var undeclared = new List<string>();
        foreach (var request in requests)
            // The check stands before a command or a query alone, and answers with its Result
            if (!typeof(ICommandBase).IsAssignableFrom(request) && !Implements(request, typeof(IQuery<>)))
                problems.Add($"{Name(request)}: is neither a command nor a query, so nothing checks who may send it");
            else if (typeof(IHasAct).IsAssignableFrom(request))
                problems.AddRange(FaultsOf(ActOf(request), typeof(ICommandBase).IsAssignableFrom(request), keys).Select(fault => $"{Name(request)}: {fault}"));
            else
                undeclared.Add(Name(request));

        return
        [
            .. problems,
            .. undeclared.Except(withoutAct).Select(name => $"{name}: a new command or query without an act"),
            .. withoutAct.Except(undeclared).Select(name => $"{name}: declared or gone, remove it from the list"),
            .. withoutAct.Zip(withoutAct.Skip(1)).Where(pair => string.CompareOrdinal(pair.First, pair.Second) >= 0)
                .Select(pair => $"{pair.Second}: repeated or out of order in the list"),
        ];
    }

    private static Act ActOf(Type request) =>
        (Act)request.GetProperty(nameof(IHasAct.Act), BindingFlags.Public | BindingFlags.Static)?.GetValue(null);

    private static IEnumerable<string> FaultsOf(Act act, bool isCommand, IReadOnlyCollection<PermissionDefinition> keys)
    {
        if (act is null)
        {
            yield return "lacks a public static Act with a value";
            yield break;
        }

        if (act.Who is null or ActWho.HoldsAny { Permissions: null or { Count: 0 } }) yield return "lacks who may do it";
        if (act.Feature is null) yield return "lacks its feature";
        else if (!Enum.IsDefined(act.Feature.Value)) yield return $"names the feature {act.Feature}, which nobody registered";
        else if (act.Feature.Value.IsSold() && act.WhenClosed is null) yield return $"lacks what it is when {act.Feature} is closed";
        if (isCommand && act.WhenClosed is ActKind.ReadOld) yield return "changes something and is declared as reading what was there";
        if (act.Part is not { } part || !Enum.IsDefined(part)) yield return "lacks its part of the screens";
        if (act.Own is { } own && string.IsNullOrWhiteSpace(own.LiftedBy)) yield return "is limited to one's own and lacks the key that lifts it";
        if (act is { Who: ActWho.LinkHolder, OpensPatientData: true }) yield return "opens patient data to the holder of a link";

        IReadOnlyList<string> named = act.Who switch
        {
            ActWho.Holds holds => [holds.Permission],
            ActWho.HoldsAny any => any.Permissions ?? [],
            _ => [],
        };
        foreach (var key in named.Append(string.IsNullOrWhiteSpace(act.Own?.LiftedBy) ? null : act.Own.LiftedBy).Where((k, i) => i < named.Count || k is not null))
            if (key is null || keys.All(k => k.Key != key))
                yield return $"names the key '{key}', which nobody registered";

        // Whoever may do it holds the lifting key too, so the limit is never there
        if (named.Count > 0 && named.All(key => key is not null && key == act.Own?.LiftedBy)) yield return $"is limited to one's own until '{act.Own.LiftedBy}', the key it asks for";
        // Everyone who may do it does so by a sold feature, whose closing wouldn't stop it
        if (act.Feature is { } feature && !feature.IsSold() && named.Count > 0 && named.All(key => keys.Any(k => k.Key == key && k.Feature is { } its && its.IsSold())))
            yield return $"is of {feature} and asks for a key of a sold feature";
    }
}
