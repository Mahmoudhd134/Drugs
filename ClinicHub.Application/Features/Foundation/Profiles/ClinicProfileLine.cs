using ClinicHub.Application.Features.Foundation.Contract;

namespace ClinicHub.Application.Features.Foundation.Profiles;

/// <summary>What the clinic's details say on their line of the setup page.</summary>
internal sealed class ClinicProfileLine : ISetupLine
{
    public Task<IReadOnlyList<SetupLineState>> AnnounceAsync(NoQuestion question, CancellationToken cancellationToken) => throw new NotImplementedException();
}
