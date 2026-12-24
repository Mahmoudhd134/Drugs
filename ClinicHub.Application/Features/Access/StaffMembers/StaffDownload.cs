using ClinicHub.Application.Features.Foundation.Contract;

namespace ClinicHub.Application.Features.Access.StaffMembers;

/// <summary>The staff in the clinic's data download.</summary>
internal sealed class StaffDownload : IDownloadPart
{
    public Task<IReadOnlyList<DownloadPart>> AnnounceAsync(NoQuestion question, CancellationToken cancellationToken) => throw new NotImplementedException();
}
