namespace ClinicHub.Application.Features.Operations.Contract;

/// <summary>May someone try again? For now today's login limits for the number answer, in every copy. Asking uses nothing up.</summary>
public interface IAttempts
{
    Task<AttemptAnswer> MayTryAsync(AttemptQuestion question, CancellationToken cancellationToken = default);
}

/// <param name="Phone">In any form the login takes. One that is no number may never try.</param>
/// <param name="IsKnownPhone">The number belongs to someone here.</param>
/// <param name="Connection">Where the request came from.</param>
/// <param name="DeviceEnteredBefore">This device was used with this number before.</param>
public sealed record AttemptQuestion(string Phone, AttemptKind Kind, bool IsKnownPhone, string Connection, bool DeviceEnteredBefore);

public enum AttemptKind
{
    AskForCode,
    WrongCode,
}

/// <param name="TryAgainAt">UTC, when not allowed; null then = never, it is no phone number.</param>
public sealed record AttemptAnswer(bool IsAllowed, DateTime? TryAgainAt = null);
