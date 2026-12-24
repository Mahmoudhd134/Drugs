using ClinicHub.Application.Features.Access.Contract;

namespace ClinicHub.Application.Features.Access.StaffMembers;

/// <summary>The order in which names of staff are shown. Pure.</summary>
internal static class StaffNames
{
    /// <summary>
    /// The Arabic names first, then the others, each in its alphabet; the same name by its id. Here and not in the query: the database's own order
    /// depends on how it was made.
    /// </summary>
    public static IReadOnlyList<StaffName> InOrder(IEnumerable<StaffName> names) =>
        names.OrderBy(n => IsArabic(n.FullName) ? 0 : 1)
            .ThenBy(n => n.FullName, StringComparer.InvariantCultureIgnoreCase)
            .ThenBy(n => n.StaffId)
            .ToList();

    /// <summary>By its first letter: a name may start with a sign or hold the other alphabet too.</summary>
    private static bool IsArabic(string name) =>
        name.FirstOrDefault(char.IsLetter) is >= '\u0600' and <= '\u06FF' or >= '\u0750' and <= '\u077F' or >= '\uFB50' and <= '\uFDFF' or >= '\uFE70' and <= '\uFEFF';
}
