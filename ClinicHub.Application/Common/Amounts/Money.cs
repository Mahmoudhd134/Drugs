namespace ClinicHub.Application.Common.Amounts;

/// <summary>Amounts of money are always <c>decimal</c>, with two digits after the point.</summary>
public static class Money
{
    /// <summary>
    /// Splits an amount so that the parts always add up to it: two parts differ by a piastre at most, the larger ones first. Over 0 parts, or an amount
    /// with less than a piastre in it, throws.
    /// </summary>
    public static IReadOnlyList<decimal> Split(decimal amount, int parts) => throw new NotImplementedException();
}
