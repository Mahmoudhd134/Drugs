using ClinicHub.Application.Features.Access.StaffMembers;

namespace ClinicHub.Application.Features.Access.Temporary;

/// <summary>The answer until the mechanism exists; replacing it is one registration.</summary>
internal sealed class TemporaryBeganToReadVisits : IBeganToReadVisits
{
    public Task<IReadOnlyList<int>> CheckAsync(IReadOnlyList<int> staffIds, CancellationToken cancellationToken = default) =>
        Task.FromResult<IReadOnlyList<int>>([]);
}
