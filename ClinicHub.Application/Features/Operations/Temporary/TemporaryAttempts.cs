using ClinicHub.Application.Features.Identity.Contract;
using ClinicHub.Application.Features.Operations.Contract;

namespace ClinicHub.Application.Features.Operations.Temporary;

/// <summary>The answer until the mechanism exists; replacing it is one registration.</summary>
internal sealed class TemporaryAttempts(ILoginLimits limits) : IAttempts
{
    public async Task<AttemptAnswer> MayTryAsync(AttemptQuestion question, CancellationToken cancellationToken = default)
    {
        var attempt = question.Kind == AttemptKind.AskForCode ? LoginAttempt.AskForCode : LoginAttempt.EnterCode;
        var limit = await limits.AskAsync(question.Phone, attempt, cancellationToken);
        return new AttemptAnswer(limit.IsAllowed, limit.TryAgainAt);
    }
}
