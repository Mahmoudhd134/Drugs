namespace ClinicHub.Application.Features.Operations.Temporary;

internal static class TimeLimit
{
    /// <summary>
    /// Tells whoever has the token that its time is over, before the source is gone: the one who waited may have stopped waiting a moment
    /// before the source's own timer, and a source that is disposed first never tells.
    /// </summary>
    public static async Task EndAsync(this CancellationTokenSource limit)
    {
        try
        {
            await limit.CancelAsync();
        }
        catch (AggregateException)
        {
            // Something that listens to the token failed. The answer is settled without it
        }
    }
}
