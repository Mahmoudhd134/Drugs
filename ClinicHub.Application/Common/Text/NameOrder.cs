using ClinicHub.Application.Common.Search;

namespace ClinicHub.Application.Common.Text;

/// <summary>The order in which people are listed by name: the one rule for every such list of a trial clinic. The older lists keep the database's.</summary>
public static class NameOrder
{
    /// <summary>
    /// The Arabic names first, then the others, each in its alphabet, whatever the shape of a letter (<see cref="SearchText.Fold"/>): «إبراهيم»، «أحمد»، «آدم».
    /// The same name by its id. Here and not in the query: the database's own order depends on how it was made.
    /// </summary>
    public static IReadOnlyList<T> InNameOrder<T, TId>(this IEnumerable<T> people, Func<T, string> name, Func<T, TId> id) =>
        people.OrderBy(p => IsArabic(name(p)) ? 0 : 1)
            .ThenBy(p => SearchText.Fold(name(p)), StringComparer.InvariantCulture)
            .ThenBy(id)
            .ToList();

    /// <summary>By its first letter: a name may start with a sign or hold the other alphabet too.</summary>
    private static bool IsArabic(string name) =>
        name.FirstOrDefault(char.IsLetter) is >= '\u0600' and <= '\u06FF' or >= '\u0750' and <= '\u077F' or >= '\uFB50' and <= '\uFDFF' or >= '\uFE70' and <= '\uFEFF';
}
