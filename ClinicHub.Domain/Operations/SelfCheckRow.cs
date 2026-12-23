namespace ClinicHub.Domain.Operations;

/// <summary>The one row the self-check writes and reads back.</summary>
public class SelfCheckRow
{
    /// <summary>Always 1.</summary>
    public int Id { get; set; }
    public Guid Value { get; set; }
    public DateTime At { get; set; }
}
