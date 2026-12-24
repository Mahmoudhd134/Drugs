using ClinicHub.Application.Common.Results;

namespace ClinicHub.Application.Features.Access.Contract;

/// <summary>Adds a person to the current clinic, in the caller's transaction. For now as today's staff page does.</summary>
/// <remarks>It checks no permission: whoever calls it adds anyone to any job, the Owner's too. So the command that calls it declares who may (<see cref="IHasAct"/>).</remarks>
public interface IStaffJoining
{
    /// <returns>A failure is that of a field: the name, the phone, a job that isn't the clinic's.</returns>
    Task<Result<StaffJoined>> AddAsync(NewStaffMember person, CancellationToken cancellationToken = default);
}

/// <param name="Phone">As typed.</param>
/// <param name="RoleIds">Their jobs, one at least.</param>
/// <param name="SeesPatients">Kept once that mark exists; for now every active staff member sees patients.</param>
public sealed record NewStaffMember(string FullName, string Phone, IReadOnlyList<int> RoleIds, bool SeesPatients);

/// <param name="StaffId">Null when they weren't added.</param>
public sealed record StaffJoined(StaffJoining Answer, int? StaffId);

public enum StaffJoining
{
    Added,
    /// <summary>The number can't receive a message, so its owner could never sign in.</summary>
    PhoneGetsNoMessages,
    AlreadyHere,
    WaitsForOwner,
}
