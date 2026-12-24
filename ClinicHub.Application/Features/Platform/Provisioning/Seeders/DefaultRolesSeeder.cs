using ClinicHub.Application.Features.Access.Contract;

namespace ClinicHub.Application.Features.Platform.Provisioning.Seeders;

/// <summary>Step 10: the ready roles of an ordinary or a trial clinic (<see cref="IReadyRoles"/>), in the current clinic.</summary>
internal sealed class DefaultRolesSeeder(IReadyRoles readyRoles) : IClinicSeeder
{
    public int Order => 10;

    /// <summary>Nobody has said yet that the owner sees patients: step 20 gives them the Owner role alone.</summary>
    public Task SeedAsync(ClinicSeedContext context, CancellationToken cancellationToken) =>
        readyRoles.MakeAsync(context.IsTrial, ownerSeesPatients: false, cancellationToken);
}
