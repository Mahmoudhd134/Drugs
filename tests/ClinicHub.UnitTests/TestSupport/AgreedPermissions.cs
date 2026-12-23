using System.Text.Json;

namespace ClinicHub.UnitTests.TestSupport;

/// <summary>One permission in the clinic's words, as agreed: the keys it stands for and the ready roles it is suggested for.</summary>
public sealed record AgreedWord(string Group, IReadOnlyList<string> Keys, IReadOnlyList<string> SuggestedFor);

/// <summary>
/// The agreed permissions (docs/features/foundation/tech.md § Features, permissions, words), written once in
/// <c>tests/fixtures/permissions.json</c> for the unit, the integration and the web app's tests.
/// </summary>
public static class AgreedPermissions
{
    private sealed record Fixture(IReadOnlyList<string> Keys, IReadOnlyList<AgreedWord> Words);

    private static readonly Fixture File = JsonSerializer.Deserialize<Fixture>(
        System.IO.File.ReadAllText(Path.Combine(AppContext.BaseDirectory, "fixtures", "permissions.json")), JsonSerializerOptions.Web);

    /// <summary>The 43 registered keys, in order.</summary>
    public static IReadOnlyList<string> Keys => File.Keys;

    /// <summary>The 11 of an ordinary clinic: the first ones.</summary>
    public static IReadOnlyList<string> OfAnOrdinaryClinic { get; } = File.Keys.Take(11).ToList();

    /// <summary>The 35 words, in order.</summary>
    public static IReadOnlyList<AgreedWord> Words => File.Words;

    /// <summary>The keys of the words suggested for a ready role, in the order of <see cref="Keys"/>.</summary>
    public static IReadOnlyList<string> SuggestedFor(string role)
    {
        var keys = Words.Where(w => w.SuggestedFor.Contains(role)).SelectMany(w => w.Keys).ToHashSet();
        return Keys.Where(keys.Contains).ToList();
    }
}
