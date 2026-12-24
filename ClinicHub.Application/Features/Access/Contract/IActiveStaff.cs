namespace ClinicHub.Application.Features.Access.Contract;

/// <summary>The current clinic's active staff members, by name.</summary>
public interface IActiveStaff
{
    Task<IReadOnlyList<StaffName>> ListAsync(CancellationToken cancellationToken = default);
}

public sealed record StaffName(int StaffId, string FullName);
