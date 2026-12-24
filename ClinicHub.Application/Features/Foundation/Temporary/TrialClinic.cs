using ClinicHub.Application.Features.Platform.Contract;

namespace ClinicHub.Application.Features.Foundation.Temporary;

/// <summary>The temporary answers are given in trial clinics only.</summary>
internal static class TrialClinic
{
    /// <summary>False in an ordinary clinic, in the template clinic and with no clinic.</summary>
    public static async Task<bool> IsTrialAsync(this ICurrentClinic clinic, CancellationToken cancellationToken) =>
        await clinic.GetAsync(cancellationToken) is { IsTrial: true };
}
