using ClinicHub.Domain.Common;

namespace ClinicHub.Domain.Platform;

/// <summary>A clinic: the unit of data ownership (Platform module).</summary>
public class Clinic : IHasTimestamps
{
    public int Id { get; set; }
    public string Name { get; set; }
    /// <summary>One of <see cref="ClinicStatus"/>.</summary>
    public string Status { get; set; } = ClinicStatus.Active;
    /// <summary>The hidden clinic holding the default drugs/protocols copied to new clinics (only one).</summary>
    public bool IsTemplate { get; set; }
    /// <summary>A trial clinic: set when the clinic is created, never changed after; the template can't be one.</summary>
    public bool IsTrial { get; init; }
    /// <summary>
    /// Set = soft deleted: hidden everywhere and nobody can enter it; its rows are kept. <see cref="Status"/>
    /// is left as it was, so a future restore only clears this.
    /// </summary>
    public DateTime? DeletedAt { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }

    /// <summary>Soft deletes the clinic (once: an already deleted clinic keeps its first time).</summary>
    public void Delete(DateTime now) => DeletedAt ??= now;
}

public static class ClinicStatus
{
    public const string Active = "active";
    public const string Suspended = "suspended";
}
