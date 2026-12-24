using ClinicHub.Application.Features.Foundation.Contract;

namespace ClinicHub.Application.Features.Access.StaffMembers;

/// <summary>What the staff say on their line of the setup page: how many are active.</summary>
internal sealed class StaffLine : ISetupLine
{
    public Task<IReadOnlyList<SetupLineState>> AnnounceAsync(NoQuestion question, CancellationToken cancellationToken) => throw new NotImplementedException();
}
