using ClinicHub.Application.Features.Identity.Contract;

namespace ClinicHub.Application.Features.Identity.Login;

/// <summary>From the same rules the login enforces.</summary>
internal sealed class LoginLimits : ILoginLimits
{
    public Task<LoginLimit> AskAsync(string phone, LoginAttempt attempt, CancellationToken cancellationToken = default) =>
        throw new NotImplementedException();
}
