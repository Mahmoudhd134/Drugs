using ClinicHub.Domain.Common;

namespace ClinicHub.Domain.Foundation;

/// <summary>Where a clinic works. Every clinic has one from the moment it is made; what belongs to a place carries its id.</summary>
public class ClinicPlace : IClinicOwned, IHasTimestamps
{
    public int Id { get; set; }
    public int ClinicId { get; set; }
    /// <summary>Null = nobody wrote it.</summary>
    public string Address { get; set; }
    /// <summary>The one made with the clinic.</summary>
    public bool IsFirst { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}
