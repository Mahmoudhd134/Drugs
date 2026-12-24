using System.Text.RegularExpressions;

namespace ClinicHub.UnitTests.TestSupport;

/// <summary>
/// The SPA files the backend must agree with, copied next to the test assembly by the csproj (<c>spa/</c>):
/// <c>features/access/permissions.&lt;module&gt;.ts</c> and the locale files <c>en/&lt;module&gt;.ts</c> / <c>ar/&lt;module&gt;.ts</c>
/// (not the files that join them: a module left out there fails in Vitest). Read as text (no TypeScript
/// toolchain here), relying on how these files are written by convention (no formatter enforces it): one key per line,
/// 4 spaces per nesting level, a nested object opened by <c>key: {</c> at the end of its line. A key written otherwise
/// (two keys on one line, 2-space indent) is not seen: see <see cref="ReaderHint"/>.
/// </summary>
public static partial class SpaSources
{
    /// <summary>Added to the failure messages of the tests that read these files, as a miss may be the reader's.</summary>
    public const string ReaderHint =
        "if the key does exist, SpaSources may not read the way it is written (one key per line, 4-space indent): see TestSupport/SpaSources.cs";

    /// <summary>The module files of a copied folder: every file but the index that joins them.</summary>
    private static IReadOnlyList<(string Name, string Text)> Modules(string folder)
    {
        var files = Directory.GetFiles(Path.Combine(AppContext.BaseDirectory, "spa", folder), "*.ts")
            .Where(path => Path.GetFileName(path) != "index.ts")
            .Order(StringComparer.Ordinal)
            .Select(path => ($"{folder}/{Path.GetFileName(path)}", File.ReadAllText(path)))
            .ToList();
        return files.Count > 0 ? files : throw new InvalidDataException($"spa/{folder}: no module file");
    }

    /// <summary>The permission keys of every module file (its <c>"resource.action"</c> literals).</summary>
    public static IReadOnlyList<string> PermissionKeys() => Modules("permissions").SelectMany(file =>
    {
        var start = PermissionsStart().Match(file.Text);
        var end = start.Success ? file.Text.IndexOf("} as const;", start.Index, StringComparison.Ordinal) : -1;
        if (end < 0) throw new InvalidDataException($"{file.Name}: no `export const …_PERMISSIONS = {{ … }} as const;`");
        return KeyLiteral().Matches(file.Text[start.Index..end]).Select(m => m.Groups[1].Value);
    }).ToList();

    /// <summary>The words a role is made of, as <c>name group: key, key</c>.</summary>
    public static IReadOnlyList<string> PermissionWords() =>
        Word().Matches(WordsFile()).Select(m => $"{m.Groups["name"].Value} {m.Groups["group"].Value}: {KeysIn(m.Groups["keys"].Value)}").ToList();

    /// <summary>What a key needs, as <c>key: key, key</c>.</summary>
    public static IReadOnlyList<string> PermissionNeeds() =>
        Need().Matches(WordsFile()).Select(m => $"{m.Groups["key"].Value}: {KeysIn(m.Groups["keys"].Value)}").ToList();

    private static string WordsFile() => File.ReadAllText(Path.Combine(AppContext.BaseDirectory, "spa", "permissionWords.ts"));

    private static string KeysIn(string list) => string.Join(", ", KeyByName().Matches(list).Select(m => m.Groups[1].Value));

    [GeneratedRegex(@"\{\s*name: ""(?<name>\w+)"", group: ""(?<group>\w+)"",\s*keys: \[(?<keys>[^\]]*)\]")]
    private static partial Regex Word();

    [GeneratedRegex(@"^    ""(?<key>\w+\.\w+)"": \[(?<keys>[^\]]*)\]", RegexOptions.Multiline)]
    private static partial Regex Need();

    [GeneratedRegex(@"PERMISSIONS\.(\w+\.\w+)")]
    private static partial Regex KeyByName();

    /// <summary>
    /// Every text of a language (<c>en</c>, <c>ar</c>) by its dotted key (<c>errors.notFound</c>,
    /// <c>permissions.drugs.list</c>), like the Vitest <c>flatten</c>: the keys of each module file's object literal,
    /// nested by their indentation.
    /// </summary>
    public static IReadOnlySet<string> LocaleKeys(string language) =>
        Modules($"locales/{language}").SelectMany(file => FileKeys(file.Name, file.Text)).ToHashSet(StringComparer.Ordinal);

    private static HashSet<string> FileKeys(string fileName, string text)
    {
        var keys = new HashSet<string>(StringComparer.Ordinal);
        var path = new List<string>();
        var inside = false;
        foreach (var line in text.Split('\n').Select(l => l.TrimEnd('\r')))
        {
            if (!inside)
            {
                inside = LocaleStart().IsMatch(line);
                continue;
            }
            if (line.StartsWith("};", StringComparison.Ordinal)) return keys;
            var match = KeyLine().Match(line);
            if (!match.Success) continue;
            var depth = match.Groups["indent"].Length / 4;
            var key = match.Groups["name"].Success ? match.Groups["name"].Value : match.Groups["quoted"].Value;
            while (path.Count >= depth) path.RemoveAt(path.Count - 1);
            if (match.Groups["rest"].Value.Trim() == "{") path.Add(key);
            else keys.Add(string.Join('.', path.Append(key)));
        }
        throw new InvalidDataException($"{fileName}: no `const … = {{ … }};` object literal");
    }

    [GeneratedRegex(@"""([a-z][a-zA-Z]*\.[a-z][a-zA-Z]*)""")]
    private static partial Regex KeyLiteral();

    [GeneratedRegex(@"^export const \w+_PERMISSIONS = \{", RegexOptions.Multiline)]
    private static partial Regex PermissionsStart();

    [GeneratedRegex(@"^const \w+(: typeof \w+)? = \{\s*$")]
    private static partial Regex LocaleStart();

    [GeneratedRegex(@"^(?<indent>(    )+)(?:(?<name>[A-Za-z_$][\w$]*)|""(?<quoted>[^""]+)""):(?<rest>.*)$")]
    private static partial Regex KeyLine();
}
