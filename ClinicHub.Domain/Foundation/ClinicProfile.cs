using ClinicHub.Domain.Common;

namespace ClinicHub.Domain.Foundation;

/// <summary>What a clinic says of itself to its patients. No row: nothing written yet. Its full name is the clinic's, its address the place's.</summary>
public class ClinicProfile : IClinicOwned, IHasTimestamps
{
    public int Id { get; set; }
    public int ClinicId { get; set; }
    /// <summary>For messages. Null = missing: never made from the full name.</summary>
    public string ShortName { get; set; }
    /// <summary>The number a patient calls: digits 0 to 9, with a leading + when it was written. Null = missing.</summary>
    public string Phone { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}
