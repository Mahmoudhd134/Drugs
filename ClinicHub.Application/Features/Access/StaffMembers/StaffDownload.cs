using ClinicHub.Application.Features.Foundation.Contract;

namespace ClinicHub.Application.Features.Access.StaffMembers;

/// <summary>
/// The staff in the clinic's data download: those who were stopped too, and never anything one signs in with but the phone. <c>stoppedAt</c> stays
/// empty for whoever was stopped without the moment being kept (<see cref="Domain.Access.Staff.StoppedAt"/>): never another date in its place.
/// </summary>
internal sealed class StaffDownload : IDownloadPart
{
    public Task<IReadOnlyList<DownloadPart>> AnnounceAsync(NoQuestion question, CancellationToken cancellationToken) =>
        Task.FromResult<IReadOnlyList<DownloadPart>>(
            [new DownloadPart("staff.csv", ["name", "phone", "jobs", "seesPatients", "state", "addedAt", "stoppedAt"], Documents: [], HoldsDoctorsWords: false)]);
}
