namespace ClinicHub.Application.Features.Operations.Contract;

/// <summary>
/// Send a code or a message to a phone. In a trial copy with no carrier the answer is "sent"; in a real copy it is "not
/// delivered" until a carrier exists. Today's login doesn't use it.
/// <para>
/// Every command runs in a transaction. Asked there, the request is saved with it and the answer is <see cref="SendState.Waiting"/>:
/// it is sent after the commit, and never when the transaction rolls back; <see cref="GetAsync"/> then tells what became of it. With no
/// transaction open it is sent at once and the answer says how it went.
/// </para>
/// </summary>
public interface ISending
{
    /// <summary>
    /// The code goes to the carrier in memory: never into a row or a log. The answer carries it back only in a trial copy,
    /// for the screen, also while it says <see cref="SendState.Waiting"/>: the caller hands it out only with its own success.
    /// </summary>
    Task<SendAnswer> SendAsync(CodeToSend code, CancellationToken cancellationToken = default);

    /// <summary>For the current clinic, or for none. The text never goes into a log.</summary>
    Task<SendAnswer> SendAsync(MessageToSend message, CancellationToken cancellationToken = default);

    /// <summary>
    /// What became of the request with this key, asked in the clinic it was made in; it sends nothing. The state and the failure only, never the
    /// number, the text or the code. Null when nobody asked with this key.
    /// </summary>
    Task<SendAnswer> GetAsync(RequestKey key, CancellationToken cancellationToken = default);
}

/// <param name="Phone">E.164.</param>
/// <param name="UsefulUntil">UTC: from this moment it is too late to send it.</param>
public sealed record CodeToSend(RequestKey Key, string Phone, string Code, DateTime UsefulUntil);

/// <param name="Phone">E.164.</param>
/// <param name="UsefulUntil">UTC: from this moment it is too late to send it.</param>
public sealed record MessageToSend(RequestKey Key, string Phone, string Text, DateTime UsefulUntil);

/// <param name="Failure">Set with <see cref="SendState.NotDelivered"/>.</param>
/// <param name="CodeForScreen">The code, in a trial copy only, and only to the request that made it.</param>
public sealed record SendAnswer(SendState State, FailureKind? Failure = null, string CodeForScreen = null);

public enum SendState
{
    /// <summary>Not sent yet, or being sent.</summary>
    Waiting,
    /// <summary>The carrier took it.</summary>
    Sent,
    /// <summary>The carrier said it arrived; one that never says so leaves it <see cref="Sent"/>.</summary>
    Delivered,
    NotDelivered,
    TooLate,
    /// <summary>
    /// It may have arrived or not: the carrier didn't answer in time (<see cref="ICarrier.Longest"/>), or the application stopped before it wrote the
    /// answer. It isn't sent again by itself; to send it again, ask with another key.
    /// </summary>
    Unknown,
}
