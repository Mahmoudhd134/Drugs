using ClinicHub.Application.Common.Amounts;
using Shouldly;

namespace ClinicHub.UnitTests.Common;

/// <summary><see cref="Money.Split"/>: no piastre is lost and none is added.</summary>
[Trait("Area", "access")]
[Trait("Case", "CLIN-034")]
public class MoneySplitTests
{
    [Fact]
    public void A_hundred_over_three_gives_the_odd_piastre_to_the_first() => Money.Split(100m, 3).ShouldBe([33.34m, 33.33m, 33.33m]);

    [Theory]
    [InlineData("0")]
    [InlineData("0.01")]
    [InlineData("0.10")]
    [InlineData("1")]
    [InlineData("12.5")]
    [InlineData("99.99")]
    [InlineData("1250")]
    [InlineData("1000000.01")]
    public void The_parts_add_up_and_differ_by_a_piastre_at_most(string text)
    {
        var amount = decimal.Parse(text, System.Globalization.CultureInfo.InvariantCulture);
        foreach (var count in Enumerable.Range(1, 13).Append(100).Append(999))
        {
            var parts = Money.Split(amount, count);

            parts.Count.ShouldBe(count);
            parts.Sum().ShouldBe(amount, $"over {count}");
            (parts.Max() - parts.Min()).ShouldBeLessThanOrEqualTo(0.01m, $"over {count}");
            parts.ShouldAllBe(p => p == decimal.Round(p, 2));
            parts.ShouldBe(parts.OrderDescending().ToList(), customMessage: $"the larger ones first, over {count}");
        }
    }

    [Fact]
    public void Money_given_back_is_split_as_what_was_taken_with_the_sign_on_each_part()
    {
        Money.Split(-100m, 3).ShouldBe([-33.34m, -33.33m, -33.33m]);
        Money.Split(-0.01m, 2).ShouldBe([-0.01m, 0m]);
    }

    [Fact]
    public void Over_one_it_is_the_amount() => Money.Split(12.5m, 1).ShouldBe([12.5m]);

    [Theory]
    [InlineData("100", 0)]
    [InlineData("0.005", 1)]
    [InlineData("33.333", 3)]
    public void Over_nobody_or_with_less_than_a_piastre_in_it_it_throws(string amount, int parts) =>
        Should.Throw<Exception>(() => Money.Split(decimal.Parse(amount, System.Globalization.CultureInfo.InvariantCulture), parts)).ShouldNotBeOfType<NotImplementedException>();
}
