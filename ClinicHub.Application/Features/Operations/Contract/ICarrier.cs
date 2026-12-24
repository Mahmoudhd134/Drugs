namespace ClinicHub.Application.Features.Operations.Contract;

/// <summary>What carries messages to phones. None is registered yet.</summary>
public interface ICarrier
{
    /// <summary>The longest one call may take. After it nobody waits for the answer, and the state is <see cref="SendState.Unknown"/>.</summary>
    static readonly TimeSpan Longest = TimeSpan.FromSeconds(30);

    /// <summary>
    /// Called with the request already saved, no transaction and no connection open, so it never uses the request's own
    /// database context. Never called twice for one request. "Not delivered" only when the other side said so: an exception of time
    /// (<see cref="TimeoutException"/>, a cancelled call) counts as unknown, any other as not delivered.
    /// </summary>
    /// <param name="cancellationToken">Ends at <see cref="Longest"/>, not when the caller goes away.</param>
    Task<SendAnswer> CarryAsync(string phone, string text, CancellationToken cancellationToken);
}
