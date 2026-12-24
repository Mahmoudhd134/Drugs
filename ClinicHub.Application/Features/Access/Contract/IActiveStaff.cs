namespace ClinicHub.Application.Features.Access.Contract;

/// <summary>The current clinic's staff members, by name: the Arabic names first, each in its alphabet.</summary>
public interface IActiveStaff
{
    Task<IReadOnlyList<StaffName>> ListAsync(CancellationToken cancellationToken = default);

    /// <summary>Those who were stopped too, for reading what is older.</summary>
    Task<IReadOnlyList<StaffName>> ListWithStoppedAsync(CancellationToken cancellationToken = default);
}

public sealed record StaffName(int StaffId, string FullName, bool IsActive = true);
