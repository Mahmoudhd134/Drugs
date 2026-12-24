using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata;

namespace ClinicHub.UnitTests.Architecture;

/// <summary>
/// Which stored values are amounts of money, and what is wrong with them. One is recognised by its name: a number that has one of <see cref="Words"/>
/// among the words of its name (<c>PriceNow</c>, <c>DiscountAmount</c>), unless the last word says that it is something else
/// (<see cref="NoAmount"/>: <c>PriceId</c>) or it is a medicine's dose. A new word for money is added to the list.
/// </summary>
internal static partial class MoneyColumns
{
    private static readonly string[] Words =
        ["Amount", "Price", "Cost", "Fee", "Fees", "Discount", "Paid", "Unpaid", "Balance", "Money", "Cash", "Salary", "Refund", "Refunded", "Debt", "Expense", "Charge", "Deposit"];
    private static readonly string[] NoAmount = ["Id", "By", "Count", "Number", "Version", "Order", "Days", "Minutes", "Percent"];
    private static readonly Type[] Numbers = [typeof(decimal), typeof(double), typeof(float), typeof(int), typeof(long), typeof(short)];

    [GeneratedRegex("[A-Z][a-z]*")]
    private static partial Regex Word();

    public static bool IsAmount(string name, Type type)
    {
        var words = Word().Matches(name).Select(m => m.Value).ToList();
        return Numbers.Contains(Bare(type)) && words.Intersect(Words).Any() && !NoAmount.Contains(words[^1]) && !words.Contains("Dose");
    }

    private static Type Bare(Type type) => Nullable.GetUnderlyingType(type) ?? type;

    /// <summary>The amounts of the tables that aren't <c>decimal</c> in a <c>numeric</c> column.</summary>
    public static List<string> InTables(IModel model) =>
        model.GetEntityTypes().SelectMany(e => e.GetProperties()).Where(p => IsAmount(p.Name, p.ClrType)).SelectMany(ProblemsOf).Order().ToList();

    private static IEnumerable<string> ProblemsOf(IProperty property)
    {
        var name = $"{property.DeclaringType.ClrType.Name}.{property.Name}";
        if (Bare(property.ClrType) != typeof(decimal)) yield return $"{name}: {Bare(property.ClrType).Name}, not Decimal";
        // Inside a JSON column it has none of its own
        if (!property.DeclaringType.IsMappedToJson() && !property.GetColumnType().StartsWith("numeric")) yield return $"{name}: its column is {property.GetColumnType()}, not numeric";
    }

    /// <summary>The amounts anywhere in these types that are floating point: an answer, a command, a row.</summary>
    public static List<string> FloatingIn(IEnumerable<Type> types) =>
        types.SelectMany(t => t.GetProperties().Where(p => p.DeclaringType == t))
            .Where(p => IsAmount(p.Name, p.PropertyType) && (Bare(p.PropertyType) == typeof(double) || Bare(p.PropertyType) == typeof(float)))
            .Select(p => $"{p.DeclaringType!.Name}.{p.Name}: {Bare(p.PropertyType).Name}").Order().ToList();
}
