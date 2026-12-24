using System.Reflection;
using System.Runtime.CompilerServices;
using ClinicHub.Application.Common.Access;
using ClinicHub.Application.Features.Foundation.Contract;

namespace ClinicHub.UnitTests.Architecture;

/// <summary>The lines the modules announce (docs/features/foundation/tech.md § Places): each a line of the setup page, with one module at most.</summary>
public static class AnnouncedLines
{
    public static IReadOnlyList<string> Of(IEnumerable<Type> types)
    {
        var announcers = types.Where(t => t is { IsAbstract: false, IsInterface: false, ContainsGenericParameters: false }
                                          && t.GetInterfaces().Any(i => i.IsGenericType && i.GetGenericTypeDefinition() == typeof(IAnnouncer<,>)))
            .Select(t => (Type: t, Line: LineOf(t))).ToList();
        return
        [
            .. announcers.Where(a => !Enum.IsDefined(a.Line) || a.Line <= Part.Setup)
                .Select(a => $"{ActDeclarations.Name(a.Type)}: {a.Line} is no line of the setup page"),
            .. announcers.Where(a => typeof(ISetupLine).IsAssignableFrom(a.Type)).GroupBy(a => a.Line).Where(g => g.Count() > 1)
                .Select(g => $"{string.Join(" and ", g.Select(a => ActDeclarations.Name(a.Type)))}: two modules on the line {g.Key}"),
        ];
    }

    /// <summary>An announcer's line doesn't hang on its services, so they are left out.</summary>
    private static Part LineOf(Type type)
    {
        var constructor = type.GetConstructors(BindingFlags.Instance | BindingFlags.Public | BindingFlags.NonPublic).FirstOrDefault();
        var announcer = constructor is null
            ? RuntimeHelpers.GetUninitializedObject(type)
            : constructor.Invoke(constructor.GetParameters().Select(p => p.ParameterType.IsValueType ? Activator.CreateInstance(p.ParameterType) : null).ToArray());
        var place = type.GetInterfaces().First(i => i.IsGenericType && i.GetGenericTypeDefinition() == typeof(IAnnouncer<,>));
        return (Part)place.GetProperty(nameof(ISetupLine.Line))!.GetValue(announcer)!;
    }
}
