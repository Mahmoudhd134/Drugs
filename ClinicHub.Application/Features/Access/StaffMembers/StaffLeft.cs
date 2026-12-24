using ClinicHub.Application.Features.Foundation.Contract;

namespace ClinicHub.Application.Features.Access.StaffMembers;

/// <summary>What is missing in the staff before the clinic is handed over: nobody sees patients (blocks), or someone never entered (does not).</summary>
internal sealed class StaffLeft : ISetupLeft
{
    public Task<IReadOnlyList<SetupLeft>> AnnounceAsync(NoQuestion question, CancellationToken cancellationToken) => throw new NotImplementedException();
}
