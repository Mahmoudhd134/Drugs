using System.Text.Json;

namespace ClinicHub.Application.Features.Operations.Requests;

/// <summary>A state, a failure or a level as its table keeps it: the enum's name in camel case.</summary>
internal static class StateNames
{
    public static string NameOf<T>(T value) where T : struct, Enum => JsonNamingPolicy.CamelCase.ConvertName(value.ToString());

    public static string NameOf<T>(T? value) where T : struct, Enum => value is { } some ? NameOf(some) : null;

    public static T Read<T>(string name) where T : struct, Enum => Enum.Parse<T>(name, ignoreCase: true);

    public static T? ReadOrNull<T>(string name) where T : struct, Enum => name is null ? null : Read<T>(name);
}
