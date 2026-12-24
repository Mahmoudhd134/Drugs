using Microsoft.Extensions.Logging;

namespace ClinicHub.Application.Features.Operations.SelfCheck;

/// <summary>Singleton: holds the last result in memory.</summary>
internal sealed class LastSelfCheck(IEnumerable<ICheckedPart> parts, TimeProvider clock, ILogger<LastSelfCheck> logger) : ISelfCheck
{
    private static readonly TimeSpan LongestTry = TimeSpan.FromSeconds(30);
    private static readonly TimeSpan FreshFor = TimeSpan.FromMinutes(3);

    private volatile SelfCheckResult last = new(false, [], null);

    public async Task RunAsync(CancellationToken cancellationToken)
    {
        var tries = await Task.WhenAll(parts.Select(async part => (part.Part, Works: await WorksAsync(part, cancellationToken))));
        var stopped = tries.Where(t => !t.Works).Select(t => t.Part).Order().ToList();
        last = new SelfCheckResult(stopped.Count == 0, stopped, clock.GetUtcNow().UtcDateTime);
    }

    public SelfCheckResult Last
    {
        get
        {
            var result = last;
            return clock.GetUtcNow().UtcDateTime - result.CheckedAt > FreshFor ? new SelfCheckResult(false, [], result.CheckedAt) : result;
        }
    }

    private async Task<bool> WorksAsync(ICheckedPart part, CancellationToken cancellationToken)
    {
        using var stop = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
        try
        {
            // On a thread of its own and not waited for past its time: a disk or a connection may hang without looking at the token
            await Task.Run(() => part.TryAsync(stop.Token), stop.Token).WaitAsync(LongestTry, clock, cancellationToken);
            return true;
        }
        catch (Exception exception) when (!cancellationToken.IsCancellationRequested)
        {
            logger.LogError("The self-check of {Part} failed: {ExceptionType}", part.Part, exception.GetType().FullName);
            return false;
        }
        finally
        {
            await stop.CancelAsync();
        }
    }
}
