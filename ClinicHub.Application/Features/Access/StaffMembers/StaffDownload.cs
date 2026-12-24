using ClinicHub.Application.Features.Foundation.Contract;

namespace ClinicHub.Application.Features.Access.StaffMembers;

/// <summary>The staff in the clinic's data download: those who were stopped too, and never anything one signs in with but the phone.</summary>
internal sealed class StaffDownload : IDownloadPart
{
    public Task<IReadOnlyList<DownloadPart>> AnnounceAsync(NoQuestion question, CancellationToken cancellationToken) =>
        Task.FromResult<IReadOnlyList<DownloadPart>>(
            [new DownloadPart("staff.csv", ["name", "phone", "jobs", "seesPatients", "state", "addedAt"], Documents: [], HoldsDoctorsWords: false)]);
}
