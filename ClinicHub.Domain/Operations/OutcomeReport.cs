using ClinicHub.Domain.Common;

namespace ClinicHub.Domain.Operations;

/// <summary>Something that works by itself said it succeeded or failed.</summary>
public class OutcomeReport : IClinicOrNone
{
    public long Id { get; set; }
    public int? ClinicId { get; set; }
    /// <summary>The work's fixed name in the code.</summary>
    public string What { get; set; }
    public DateTime At { get; set; }
    /// <summary>Null = it succeeded; so is <see cref="Failure"/>.</summary>
    public string Level { get; set; }
    public string Failure { get; set; }
}
