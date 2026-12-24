using System.Reflection;
using ClinicHub.Application.Features.Operations.Contract;

namespace ClinicHub.UnitTests.Operations;

/// <summary>
/// What the types of the infrastructure's requests must ask for, and what a failure's must have no place for (docs/features/operations/tech.md
/// "The six requests"). Give it the types of any assembly; each problem names the module, the type and what is missing or too much.
/// </summary>
public static class RequestAndFailureTypes
{
    /// <summary>What a request must be written with, by the answer it gets.</summary>
    private static readonly Dictionary<Type, string[]> TimesByAnswer = new()
    {
        [typeof(SendAnswer)] = [nameof(MessageToSend.UsefulUntil)],
        [typeof(TimedAnswer)] = [nameof(TimedRequest.DueAt), nameof(TimedRequest.UsefulUntil)],
        [typeof(EraseAnswer)] = [],
    };

    /// <summary>All a failure may say besides its kind and level (enums): what failed, the clinic, the time; and a kept row's own columns.</summary>
    private static readonly HashSet<(string Name, Type Type)> MaySay =
    [
        ("What", typeof(string)), ("ClinicId", typeof(int?)), ("At", typeof(DateTime)),
        ("Id", typeof(long)), ("Level", typeof(string)), ("Failure", typeof(string)),
    ];

    /// <summary>
    /// The requests that could be written without a key or a time: whatever an interface takes and answers with a request's answer.
    /// A carrier (<see cref="ICarrier"/>) isn't asked by a module.
    /// </summary>
    public static List<string> RequestGaps(IEnumerable<Type> types) =>
        (from type in types
         where type.IsInterface && type != typeof(ICarrier)
         from method in type.GetMethods()
         let answer = method.ReturnType.IsGenericType ? method.ReturnType.GetGenericArguments()[0] : method.ReturnType
         where TimesByAnswer.ContainsKey(answer)
         from request in method.GetParameters().Select(p => p.ParameterType)
         where request != typeof(CancellationToken) && request != typeof(RequestKey)
         from gap in GapsOf(request, TimesByAnswer[answer])
         select $"{ModuleOf(type)}: {request.Name}, asked through {type.Name}, can be written without {gap}")
        .Distinct().Order(StringComparer.Ordinal).ToList();

    private static IEnumerable<string> GapsOf(Type request, string[] times)
    {
        var ways = request.GetConstructors().Select(c => c.GetParameters()).DefaultIfEmpty([]).ToList();
        if (!ways.All(way => way.Any(p => p.ParameterType == typeof(RequestKey) && !p.IsOptional)))
            yield return "a key";
        foreach (var time in times)
            if (!ways.All(way => way.Any(p => p.Name == time && p.ParameterType == typeof(DateTime) && !p.IsOptional)))
                yield return time;
    }

    /// <summary>The places in a failure for anything but its kind, what failed, the clinic and the time: every <see cref="Outcome"/>, and every type of a module that calls itself a failure or an outcome.</summary>
    public static List<string> FailurePlaces(IEnumerable<Type> types) =>
        (from type in FailureTypes(types)
         from place in PlacesOf(type)
         where !place.Type.IsEnum && !MaySay.Contains(place)
         select $"{ModuleOf(type)}: {type.Name} has a place for {place.Name} ({place.Type.Name})")
        .Distinct().Order(StringComparer.Ordinal).ToList();

    public static IEnumerable<Type> FailureTypes(IEnumerable<Type> types) => types.Where(t =>
        !t.IsInterface && !t.IsEnum && ModuleOf(t) is not null
        && (typeof(Outcome).IsAssignableFrom(t) || t.Name.Contains("Failure") || t.Name.Contains("Outcome")));

    private static IEnumerable<(string Name, Type Type)> PlacesOf(Type type)
    {
        const BindingFlags all = BindingFlags.Public | BindingFlags.Instance;
        var places = type.GetProperties(all).Select(p => (p.Name, p.PropertyType)).Concat(type.GetFields(all).Select(f => (f.Name, f.FieldType)));
        // What it is made with counts too, even when nothing shows it; a service's constructor takes services
        return typeof(Outcome).IsAssignableFrom(type)
            ? places.Concat(type.GetConstructors().SelectMany(c => c.GetParameters()).Select(p => (p.Name, p.ParameterType)))
            : places;
    }

    /// <summary><c>…Features.&lt;Module&gt;…</c> or <c>ClinicHub.Domain.&lt;Module&gt;</c>; null for what belongs to no module.</summary>
    private static string ModuleOf(Type type)
    {
        var parts = (type.Namespace ?? "").Split('.');
        var at = Math.Max(Array.LastIndexOf(parts, "Features"), Array.LastIndexOf(parts, "Domain"));
        return at >= 0 && at + 1 < parts.Length && parts[at + 1] != "Common" ? parts[at + 1] : null;
    }
}
