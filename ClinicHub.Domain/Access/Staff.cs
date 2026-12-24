using ClinicHub.Domain.Common;
using ClinicHub.Domain.Identity;

namespace ClinicHub.Domain.Access;

/// <summary>
/// A user's membership in one clinic (Access module): which clinics a user can enter, and with which
/// <see cref="Roles"/> (their permissions are the union).
/// </summary>
public class Staff : IClinicOwned, IHasTimestamps
{
    public int Id { get; set; }
    public int ClinicId { get; set; }
    public int UserId { get; set; }
    public User User { get; set; }
    public string FullName { get; set; }
    /// <summary>Inactive staff cannot enter the clinic.</summary>
    public bool IsActive { get; set; } = true;
    /// <summary>When they first entered this clinic; null = not yet. Written once.</summary>
    public DateTime? FirstEnteredAt { get; set; }
    /// <summary>When they were stopped (<see cref="IsActive"/>); null = they work here, or were stopped before the moment was kept.</summary>
    public DateTime? StoppedAt { get; set; }
    public List<StaffRole> Roles { get; set; } = [];
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}
