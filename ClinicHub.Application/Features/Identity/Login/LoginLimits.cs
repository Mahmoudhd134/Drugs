using ClinicHub.Application.Common.Abstractions;
using ClinicHub.Application.Common.Settings;
using ClinicHub.Application.Features.Identity.Contract;
using Microsoft.EntityFrameworkCore;

namespace ClinicHub.Application.Features.Identity.Login;

/// <summary>From the same rules the login enforces (<see cref="LoginRules"/>).</summary>
internal sealed class LoginLimits(IAppDbContext db, IPhoneNormalizer phones, PlatformSettings platform, OtpSettings otp, TimeProvider clock) : ILoginLimits
{
    public async Task<LoginLimit> AskAsync(string typed, LoginAttempt attempt, CancellationToken cancellationToken = default)
    {
        // Codes are found by the stored form: in any other nothing would be found, and the answer would always be yes
        if (phones.Normalize(typed, platform.DefaultRegion) is not { } phone)
            return new LoginLimit(false, null);
        var now = clock.GetUtcNow().UtcDateTime;
        if (attempt == LoginAttempt.EnterCode)
        {
            var latest = await db.OtpCodes.AsNoTracking().LatestOf(phone).FirstOrDefaultAsync(cancellationToken);
            if (latest is null || !LoginRules.IsDead(latest, otp))
                return new LoginLimit(true, null);
            // Only a new code opens the tries again
            return new LoginLimit(false, await NextCodeAtAsync(phone, now, cancellationToken) ?? now);
        }

        var nextCodeAt = await NextCodeAtAsync(phone, now, cancellationToken);
        return new LoginLimit(nextCodeAt is null, nextCodeAt);
    }

    private async Task<DateTime?> NextCodeAtAsync(string phone, DateTime now, CancellationToken cancellationToken) =>
        LoginRules.NextCodeAt(await db.OtpCodes.AsNoTracking().MadeInLastHour(phone, now).ToListAsync(cancellationToken), now, otp);
}
