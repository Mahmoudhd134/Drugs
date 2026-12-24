using System.Globalization;
using ClinicHub.Application.Common.Text;
using ClinicHub.Application.Common.Validation;
using ClinicHub.Domain.Common;

namespace ClinicHub.Application.Features.Foundation.Profiles;

/// <summary>What is saved of what a person typed into the clinic's details.</summary>
internal static class ProfileText
{
    /// <summary>Without the spaces around it; null when nothing is left.</summary>
    public static string Of(string typed) => ValidationExtensions.IsBlank(typed) ? null : typed.Trim();

    /// <summary>
    /// The digits as 0 to 9, with the + it began with; null when nothing was typed. False: anything but digits, spaces, dashes and that +, or too few or too
    /// many digits. Invisible marks, which come with a pasted number, don't count.
    /// </summary>
    public static bool TryPhone(string typed, out string phone)
    {
        phone = null;
        if (ValidationExtensions.IsBlank(typed))
            return true;
        var written = string.Concat(Digits.Latin(typed).Where(c => !IsBetweenDigits(c)));
        var digits = written.StartsWith('+') ? written[1..] : written;
        if (digits.Length is < FieldLimits.ClinicPhoneMinDigits or > FieldLimits.ClinicPhoneMaxDigits || !digits.All(char.IsAsciiDigit))
            return false;
        phone = written;
        return true;
    }

    private static bool IsBetweenDigits(char c) =>
        char.IsWhiteSpace(c) || char.GetUnicodeCategory(c) is UnicodeCategory.DashPunctuation or UnicodeCategory.Format;
}
