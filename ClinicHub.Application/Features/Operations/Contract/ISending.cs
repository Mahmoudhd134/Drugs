namespace ClinicHub.Application.Features.Operations.Contract;

/// <summary>
/// Send a code or a message to a phone. In a trial copy with no carrier the answer is "sent"; in a real copy it is "not
/// delivered" until a carrier exists. Today's login doesn't use it.
/// </summary>
public interface ISending
{
    /// <summary>
    /// The code goes to the carrier in memory: never into a row or a log. The answer carries it back only in a trial copy,
    /// for the screen.
    /// </summary>
    Task<SendAnswer> SendAsync(CodeToSend code, CancellationToken cancellationToken = default);

    /// <summary>For the current clinic, or for none. The text never goes into a log.</summary>
    Task<SendAnswer> SendAsync(MessageToSend message, CancellationToken cancellationToken = default);
}

/// <param name="Phone">E.164.</param>
/// <param name="UsefulUntil">UTC: from this moment it is too late to send it.</param>
public sealed record CodeToSend(RequestKey Key, string Phone, string Code, DateTime UsefulUntil);

/// <param name="Phone">E.164.</param>
/// <param name="UsefulUntil">UTC: from this moment it is too late to send it.</param>
public sealed record MessageToSend(RequestKey Key, string Phone, string Text, DateTime UsefulUntil);

/// <param name="Failure">Set with <see cref="SendState.NotDelivered"/>.</param>
/// <param name="CodeForScreen">The code, in a trial copy only.</param>
public sealed record SendAnswer(SendState State, FailureKind? Failure = null, string CodeForScreen = null);

public enum SendState
{
    Waiting,
    /// <summary>The carrier took it.</summary>
    Sent,
    /// <summary>The carrier said it arrived; one that never says so leaves it <see cref="Sent"/>.</summary>
    Delivered,
    NotDelivered,
    TooLate,
    Unknown,
}
