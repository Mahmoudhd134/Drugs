using ClinicHub.Application.Common.Results;

namespace ClinicHub.Application.Features.Operations.Contract;

/// <summary>
/// Do something at a time, in the current clinic. For now it is done once at its time, with no second try; in a real copy
/// it fails.
/// </summary>
public interface ITimedRequests
{
    /// <summary>The first one with a key counts: asked again with another time, it stays as it was. To change it: <see cref="ReplaceAsync"/>.</summary>
    Task<TimedAnswer> AskAsync(TimedRequest request, CancellationToken cancellationToken = default);

    /// <summary>
    /// The request with this key is now this one, whether there was one or not: it waits for its new time, also when the one
    /// before was cancelled, missed or failed. One that is being done or is done stays as it was, and its state comes back: to have the
    /// thing done once more, ask with another key.
    /// </summary>
    Task<TimedAnswer> ReplaceAsync(TimedRequest request, CancellationToken cancellationToken = default);

    /// <summary>
    /// A request that waits is no longer needed. Any other stays as it was. Its state comes back; null when nobody asked with
    /// this key.
    /// </summary>
    Task<TimedAnswer> CancelAsync(RequestKey key, CancellationToken cancellationToken = default);

    /// <summary>Null when nobody asked with this key.</summary>
    Task<TimedAnswer> GetAsync(RequestKey key, CancellationToken cancellationToken = default);
}

/// <param name="Work">Which <see cref="ITimedWork"/> does it (<see cref="ITimedWork.Name"/>).</param>
/// <param name="DueAt">UTC.</param>
/// <param name="UsefulUntil">UTC: from this moment it is missed, not done.</param>
/// <param name="Subject">What it is about, for the work itself (a record's id). Never a name, a phone or a text.</param>
public sealed record TimedRequest(RequestKey Key, string Work, DateTime DueAt, DateTime UsefulUntil, string Subject);

public sealed record TimedAnswer(TimedState State, FailureKind? Failure = null);

public enum TimedState
{
    WaitingForItsTime,
    Working,
    Done,
    NoLongerNeeded,
    Missed,
    Failed,
}

/// <summary>
/// A kind of work that is done at a time. The module implements and registers it (scoped); it runs with nobody signed in,
/// inside the request's clinic, as the system (<c>ISystemCaller</c>): it may send the commands whose act says so
/// (<c>Act.SystemToo</c>, <c>ActWho.TheSystem</c>). Work whose module is gone counts as no longer needed.
/// </summary>
public interface ITimedWork
{
    string Name { get; }
    /// <summary>Asked when the time comes.</summary>
    Task<bool> IsStillNeededAsync(string subject, CancellationToken cancellationToken);
    /// <summary>What it came to, e.g. the result of the command it sent: a failure ends the request as failed.</summary>
    Task<Result> RunAsync(string subject, CancellationToken cancellationToken);
}
