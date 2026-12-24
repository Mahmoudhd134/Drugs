namespace ClinicHub.Application.Features.Operations.SelfCheck;

/// <summary>Singleton: holds the last result in memory.</summary>
internal sealed class LastSelfCheck : ISelfCheck
{
    public Task RunAsync(CancellationToken cancellationToken) => throw new NotImplementedException();

    public SelfCheckResult Last => new(false, [], null);
}
