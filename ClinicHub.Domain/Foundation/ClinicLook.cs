using ClinicHub.Domain.Common;

namespace ClinicHub.Domain.Foundation;

/// <summary>What a clinic chose for its look. The choice only, never the shades worked out from it. No row: ours.</summary>
public class ClinicLook : IClinicOwned, IHasTimestamps
{
    public int Id { get; set; }
    public int ClinicId { get; set; }
    /// <summary>The ready-made look's name, e.g. <c>nasim</c>.</summary>
    public string Theme { get; set; }
    /// <summary><c>#RRGGBB</c>; null = the look's own colour.</summary>
    public string Color { get; set; }
    /// <summary>An attachment of the module <c>clinicLogo</c>; null = the first letter of the clinic's name.</summary>
    public Guid? LogoId { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}
