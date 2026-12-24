namespace ClinicHub.Application.Common.Text;

public static class Digits
{
    /// <summary>The text with every Arabic and Persian digit as 0 to 9; the rest as it is. Null stays null.</summary>
    public static string Latin(string text) => text is null ? null : string.Concat(text.Select(Latin));

    private static char Latin(char c) => c switch
    {
        >= '\u0660' and <= '\u0669' => (char)(c - '\u0660' + '0'),
        >= '\u06F0' and <= '\u06F9' => (char)(c - '\u06F0' + '0'),
        _ => c,
    };
}
