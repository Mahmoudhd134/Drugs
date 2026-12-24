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
    /// before was done, cancelled, missed or failed, so a thing that moves keeps its key. One that is done and gets the time it already had stays
    /// done: nothing moved. One that is being done at this moment stays as it was, and the answer says <see cref="TimedState.Working"/>: the new time isn't
    /// kept, so ask again when that one has ended.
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

/// <param name="Work">Which <see cref="ITimedWork"/> does it: the name it is registered by. An unknown one throws.</param>
/// <param name="DueAt">UTC.</param>
/// <param name="UsefulUntil">UTC: from this moment it is missed, not done. Later than <paramref name="DueAt"/>, or it throws.</param>
/// <param name="Subject">What it is about, for the work itself (a record's id), at most 200 characters. Never a name, a phone or a text.</param>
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
/// A kind of work that is done at a time. Registered by its name in <c>AddApplication</c>: <c>services.AddTimedWork&lt;TWork&gt;(name)</c>. It is built
/// alone, when a request asks for it, and runs with nobody signed in, inside the request's clinic, as the system
/// (<c>ISystemCaller</c>): it may send the commands whose act says so (<c>Act.SystemToo</c>, <c>ActWho.TheSystem</c>). Work whose module is gone
/// counts as no longer needed.
/// </summary>
public interface ITimedWork
{
    /// <summary>The longest one may take, <see cref="IsStillNeededAsync"/> included. After it the request has failed (<see cref="FailureKind.TookTooLong"/>) and the next one runs.</summary>
    static readonly TimeSpan Longest = TimeSpan.FromMinutes(5);

    /// <summary>Asked when the time comes.</summary>
    Task<bool> IsStillNeededAsync(string subject, CancellationToken cancellationToken);

    /// <summary>
    /// What it came to, e.g. the result of the command it sent: a failure ends the request as failed. The whole run is one transaction, committed together
    /// with "done": a failure, an exception, the limit and a stop of the application roll back everything it saved in its scope.
    /// </summary>
    /// <remarks>
    /// What the module keeps to: pass the token on to everything, and stop when it ends. What isn't in that transaction
    /// can't be rolled back (a scope or a connection of its own, a file, a call to another service), so it does no such thing after the token ended. What must happen
    /// outside goes through <c>IAfterCommit</c>, as every message does. Large work is cut into several requests.
    /// </remarks>
    /// <param name="cancellationToken">Ends at <see cref="Longest"/> and when the application stops.</param>
    Task<Result> RunAsync(string subject, CancellationToken cancellationToken);
}
