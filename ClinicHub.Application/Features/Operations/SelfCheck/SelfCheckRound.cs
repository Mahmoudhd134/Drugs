using ClinicHub.Application.Common.Abstractions;

namespace ClinicHub.Application.Features.Operations.SelfCheck;

internal sealed class SelfCheckRound(ISelfCheck selfCheck) : IBackgroundWork
{
    public TimeSpan Every => TimeSpan.FromMinutes(1);

    public Task RunAsync(CancellationToken cancellationToken) => selfCheck.RunAsync(cancellationToken);
}
