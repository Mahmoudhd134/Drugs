namespace ClinicHub.Application.Features.Access.Contract;

/// <summary>When a staff member first entered their clinic. Kept in every clinic, shown nowhere yet.</summary>
public interface IStaffEntries
{
    /// <summary>They are entering now. Only the first time is kept; every later one changes nothing.</summary>
    Task EnteredAsync(int staffId, CancellationToken cancellationToken = default);

    /// <summary>UTC; null = not yet, or no staff member of the current clinic.</summary>
    Task<DateTime?> FirstAsync(int staffId, CancellationToken cancellationToken = default);
}
