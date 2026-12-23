using ClinicHub.Domain.Common;

namespace ClinicHub.Domain.Operations;

/// <summary>Something to do at a time, in a clinic.</summary>
public class TimedTask : IClinicOwned, IHasTimestamps
{
    public long Id { get; set; }
    public int ClinicId { get; set; }
    public string Module { get; set; }
    public string Key { get; set; }
    /// <summary>The work's name in the code.</summary>
    public string Work { get; set; }
    public string Subject { get; set; }
    public DateTime DueAt { get; set; }
    public DateTime UsefulUntil { get; set; }
    /// <summary>The state's name (<c>TimedState</c>, camel case); so is <see cref="Failure"/>.</summary>
    public string State { get; set; }
    public string Failure { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}
