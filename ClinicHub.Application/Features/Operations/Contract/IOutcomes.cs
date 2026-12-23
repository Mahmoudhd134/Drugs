namespace ClinicHub.Application.Features.Operations.Contract;

/// <summary>Say that something which works by itself succeeded or failed. For now kept, and nobody is alerted.</summary>
public interface IOutcomes
{
    /// <summary>For the current clinic, or for none; the time is the clock's.</summary>
    Task ReportAsync(Outcome outcome, CancellationToken cancellationToken = default);
}

/// <summary>What happened: <see cref="Success"/> or <see cref="Failure"/>. No place for a patient, a number or a text.</summary>
/// <param name="What">The work's fixed name in the code, e.g. <c>selfCheck</c>.</param>
public abstract record Outcome(string What)
{
    public sealed record Success(string What) : Outcome(What);
    public sealed record Failure(string What, FailureLevel Level, FailureKind Kind) : Outcome(What);
}

public enum FailureLevel
{
    Urgent,
    InTheMorningMessage,
}
