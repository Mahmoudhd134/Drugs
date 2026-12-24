namespace ClinicHub.Application.Features.Identity.Contract;

/// <summary>What today's login would answer for a number at this moment. Asking uses nothing up.</summary>
public interface ILoginLimits
{
    /// <param name="phone">E.164.</param>
    Task<LoginLimit> AskAsync(string phone, LoginAttempt attempt, CancellationToken cancellationToken = default);
}

public enum LoginAttempt
{
    AskForCode,
    /// <summary>One more try after a wrong code.</summary>
    EnterCode,
}

/// <param name="TryAgainAt">UTC, when not allowed.</param>
public sealed record LoginLimit(bool IsAllowed, DateTime? TryAgainAt);
