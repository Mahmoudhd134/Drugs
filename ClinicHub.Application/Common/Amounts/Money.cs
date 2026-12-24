namespace ClinicHub.Application.Common.Amounts;

/// <summary>Amounts of money are always <c>decimal</c>, with two digits after the point.</summary>
public static class Money
{
    /// <summary>
    /// Splits an amount so that the parts always add up to it: two parts differ by a piastre at most, the larger ones first. Over 0 parts, or an amount
    /// with less than a piastre in it, throws. A negative amount is split like the positive one, with the sign on each part, so what is given back is
    /// split as it was paid.
    /// </summary>
    public static IReadOnlyList<decimal> Split(decimal amount, int parts)
    {
        ArgumentOutOfRangeException.ThrowIfLessThan(parts, 1);
        var piastres = amount * 100;
        if (piastres != decimal.Truncate(piastres))
            throw new ArgumentException($"{amount} has less than a piastre in it.", nameof(amount));
        // Both carry the amount's sign
        var left = piastres % parts;
        var each = (piastres - left) / parts;
        return [.. Enumerable.Range(0, parts).Select(i => (i < Math.Abs(left) ? each + Math.Sign(left) : each) / 100)];
    }
}
