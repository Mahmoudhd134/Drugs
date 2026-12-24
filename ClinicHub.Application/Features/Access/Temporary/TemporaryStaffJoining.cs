using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Access.Contract;

namespace ClinicHub.Application.Features.Access.Temporary;

/// <summary>The answer until the mechanism exists; replacing it is one registration.</summary>
internal sealed class TemporaryStaffJoining : IStaffJoining
{
    public Task<Result<StaffJoined>> AddAsync(NewStaffMember person, CancellationToken cancellationToken = default) => throw new NotImplementedException();
}
