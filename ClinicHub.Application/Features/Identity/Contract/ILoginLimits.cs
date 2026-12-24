namespace ClinicHub.Application.Features.Identity.Contract;

/// <summary>What today's login would answer for a number at this moment. Asking uses nothing up.</summary>
public interface ILoginLimits
{
    /// <param name="phone">As it was typed or stored: brought to the stored form first, as the login does. One that can't be is refused.</param>
    Task<LoginLimit> AskAsync(string phone, LoginAttempt attempt, CancellationToken cancellationToken = default);
}

public enum LoginAttempt
{
    AskForCode,
    /// <summary>One more try after a wrong code.</summary>
    EnterCode,
}

/// <param name="TryAgainAt">UTC, when not allowed; null then = never, it is no phone number.</param>
public sealed record LoginLimit(bool IsAllowed, DateTime? TryAgainAt);
