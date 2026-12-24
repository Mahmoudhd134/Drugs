using ClinicHub.Application.Common.Text;
using Shouldly;

namespace ClinicHub.UnitTests.Common;

/// <summary><see cref="Digits.Latin"/>: what is typed with Arabic digits is kept with 0 to 9.</summary>
[Trait("Area", "access")]
[Trait("Case", "CLIN-009")]
public class DigitsTests
{
    [Theory]
    [InlineData("٠١٢٣٤٥٦٧٨٩", "0123456789")]
    [InlineData("۰۱۲۳۴۵۶۷۸۹", "0123456789")]
    [InlineData("٠١٠٠٠٠٠٠٠٠٩", "01000000009")]
    [InlineData("0123456789", "0123456789")]
    [InlineData("+٢٠ 10-٠", "+20 10-0")]
    [InlineData("الرقم ٣", "الرقم 3")]
    [InlineData("", "")]
    public void Every_Arabic_and_Persian_digit_becomes_0_to_9_and_the_rest_stays(string typed, string kept) => Digits.Latin(typed).ShouldBe(kept);
}
