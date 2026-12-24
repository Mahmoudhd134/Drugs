using ClinicHub.Application.Features.Foundation.Contract;

namespace ClinicHub.Application.Features.Foundation.Profiles;

/// <summary>The clinic's details in its data download.</summary>
internal sealed class ClinicProfileDownload : IDownloadPart
{
    public Task<IReadOnlyList<DownloadPart>> AnnounceAsync(NoQuestion question, CancellationToken cancellationToken) => throw new NotImplementedException();
}
