using System.Text.Json;
using System.Text.Json.Serialization;

namespace ClinicHub.Application.Features.Foundation.Temporary;

/// <summary>How a row of <c>FoundationEntries</c> keeps what it was given.</summary>
internal static class KeptJson
{
    private static readonly JsonSerializerOptions Options = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter(JsonNamingPolicy.CamelCase) },
    };

    public static string Write(object data) => JsonSerializer.Serialize(data, Options);

    public static T Read<T>(string data) => JsonSerializer.Deserialize<T>(data, Options);
}
