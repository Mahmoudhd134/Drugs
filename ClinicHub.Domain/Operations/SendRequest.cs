using ClinicHub.Domain.Common;

namespace ClinicHub.Domain.Operations;

/// <summary>A code or a message someone asked to send: its state only. Never the number, the text or the code.</summary>
public class SendRequest : IClinicOrNone, IHasTimestamps
{
    public long Id { get; set; }
    public int? ClinicId { get; set; }
    public string Module { get; set; }
    public string Key { get; set; }
    /// <summary>A code, not a message.</summary>
    public bool IsCode { get; set; }
    /// <summary>The state's name (<c>SendState</c>, camel case); so is <see cref="Failure"/>.</summary>
    public string State { get; set; }
    public string Failure { get; set; }
    /// <summary>"Sent" is only a trial copy's answer: no carrier had it.</summary>
    public bool IsTrialAnswer { get; set; }
    public DateTime UsefulUntil { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}
