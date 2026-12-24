namespace ClinicHub.Application.Features.Access.Contract;

/// <summary>The jobs a new clinic starts with.</summary>
public interface IReadyRoles
{
    /// <summary>Makes them in the current clinic, in the caller's transaction: all or none.</summary>
    /// <param name="isTrial">A trial clinic starts with the five, every other one with its three.</param>
    /// <param name="ownerSeesPatients">Then the owner has the doctor's job too.</param>
    Task<ReadyRolesMade> MakeAsync(bool isTrial, bool ownerSeesPatients, CancellationToken cancellationToken = default);
}

/// <param name="OwnersRoleIds">The jobs the owner gets.</param>
public sealed record ReadyRolesMade(IReadOnlyList<int> OwnersRoleIds);
