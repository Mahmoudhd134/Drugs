using ClinicHub.Application.Features.Platform.Clinics;

namespace ClinicHub.Application.Features.Platform.Provisioning;

/// <summary>
/// Creates a clinic ready to use (HLD 7.3, design D5). It never opens or checks transactions: the caller has one open, so
/// any failure rolls everything back. Two callers: the <c>CreateClinicCommand</c> handler (never a trial clinic) and
/// the dev seed for its trial clinics. Everyone else sends the command.
/// </summary>
public interface IClinicProvisioner
{
    /// <summary>
    /// Inserts the clinic (<c>active</c>), then, inside it (<c>IClinicScope.Use</c>), runs every
    /// <see cref="IClinicSeeder"/> by <see cref="IClinicSeeder.Order"/>, and returns the new clinic.
    /// <paramref name="name"/> and <paramref name="ownerName"/> come trimmed, <paramref name="ownerPhone"/>
    /// normalized (E.164), from the caller. <paramref name="isTrial"/> can't be changed later.
    /// </summary>
    Task<ClinicDetails> ProvisionAsync(string name, string ownerPhone, string ownerName, bool isTrial,
        CancellationToken cancellationToken);
}
