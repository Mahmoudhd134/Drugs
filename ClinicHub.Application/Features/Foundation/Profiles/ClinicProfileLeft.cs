using ClinicHub.Application.Features.Foundation.Contract;

namespace ClinicHub.Application.Features.Foundation.Profiles;

/// <summary>What is missing in the clinic's details before it is handed over: none of it blocks.</summary>
internal sealed class ClinicProfileLeft : ISetupLeft
{
    public Task<IReadOnlyList<SetupLeft>> AnnounceAsync(NoQuestion question, CancellationToken cancellationToken) => throw new NotImplementedException();
}
