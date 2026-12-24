using ClinicHub.Application.Common.Settings;
using ClinicHub.Domain.Identity;

namespace ClinicHub.Application.Features.Identity.Login;

/// <summary>The limits of the login codes, once: the login enforces them and <see cref="LoginLimits"/> answers from them.</summary>
internal static class LoginRules
{
    /// <summary>When each of the phone's codes of the last hour was made, newest first.</summary>
    public static IQueryable<DateTime> MadeInLastHour(this IQueryable<OtpCode> codes, string phone, DateTime now)
    {
        var hourAgo = now.AddHours(-1);
        return codes.Where(c => c.Phone == phone && c.CreatedAt > hourAgo).OrderByDescending(c => c.CreatedAt).Select(c => c.CreatedAt);
    }

    /// <summary>The phone's codes, the only one that can be used first.</summary>
    public static IQueryable<OtpCode> LatestOf(this IQueryable<OtpCode> codes, string phone) =>
        codes.Where(c => c.Phone == phone).OrderByDescending(c => c.CreatedAt).ThenByDescending(c => c.Id);

    /// <summary>When the phone may have a new code, after <paramref name="lastHour"/> (<see cref="MadeInLastHour"/>); null = now.</summary>
    public static DateTime? NextCodeAt(IReadOnlyList<DateTime> lastHour, DateTime now, OtpSettings otp)
    {
        if (lastHour.Count > 0 && lastHour[0].AddSeconds(otp.ResendSeconds) > now)
            return lastHour[0].AddSeconds(otp.ResendSeconds);
        return lastHour.Count >= otp.MaxPerPhonePerHour ? lastHour[^1].AddHours(1) : null;
    }

    /// <summary>The code took all the wrong tries it may.</summary>
    public static bool IsDead(OtpCode code, OtpSettings otp) => code.Attempts >= otp.MaxAttempts;
}
