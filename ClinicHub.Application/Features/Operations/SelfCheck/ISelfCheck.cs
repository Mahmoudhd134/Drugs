namespace ClinicHub.Application.Features.Operations.SelfCheck;

/// <summary>
/// The application checks itself every minute: it writes and reads a row of its own and a file of its own, 30 seconds each
/// at most. Whoever asks gets the last result and never starts a check.
/// </summary>
public interface ISelfCheck
{
    /// <summary>One check: called by the background work, and by the tests.</summary>
    Task RunAsync(CancellationToken cancellationToken);

    /// <summary>The last result; "no" without a part when there is none yet or it is older than 3 minutes. Never touches the database.</summary>
    SelfCheckResult Last { get; }
}

/// <param name="Stopped">The parts that stopped; empty with <paramref name="Works"/> false = no fresh result.</param>
/// <param name="CheckedAt">UTC; null when no check ended yet.</param>
public sealed record SelfCheckResult(bool Works, IReadOnlyList<CheckedPart> Stopped, DateTime? CheckedAt);

public enum CheckedPart
{
    Data,
    Files,
}
