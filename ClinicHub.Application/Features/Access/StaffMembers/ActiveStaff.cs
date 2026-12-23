using ClinicHub.Application.Features.Access.Contract;

namespace ClinicHub.Application.Features.Access.StaffMembers;

/// <summary>By name, then by id.</summary>
internal sealed class ActiveStaff : IActiveStaff
{
    public Task<IReadOnlyList<StaffName>> ListAsync(CancellationToken cancellationToken = default) =>
        throw new NotImplementedException();
}
