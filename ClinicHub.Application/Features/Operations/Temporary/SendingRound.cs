using ClinicHub.Application.Common.Abstractions;
using ClinicHub.Application.Features.Operations.Contract;
using ClinicHub.Application.Features.Operations.Requests;
using Microsoft.EntityFrameworkCore;

namespace ClinicHub.Application.Features.Operations.Temporary;

/// <summary>
/// A request still waiting after the longest a carrier may take, or after its time to be useful, was left by an application
/// that stopped: nobody knows whether it went out. It isn't sent again, since the phone may have it.
/// </summary>
internal sealed class SendingRound(IAppDbContext db, TimeProvider clock) : IBackgroundWork
{
    private static readonly string Waiting = StateNames.NameOf(SendState.Waiting);
    private static readonly string Unknown = StateNames.NameOf(SendState.Unknown);

    public Task RunAsync(CancellationToken cancellationToken)
    {
        var now = clock.GetUtcNow().UtcDateTime;
        var latest = now - ICarrier.Longest;
        // Every clinic's rows and nobody's. One statement: an answer that came in the meantime stays. The state is written into it, as the partial index asks
        return db.SendRequests.IgnoreQueryFilters()
            .Where(r => r.State == EF.Constant(Waiting) && (r.CreatedAt < latest || r.UsefulUntil <= now))
            .ExecuteUpdateAsync(s => s.SetProperty(r => r.State, Unknown).SetProperty(r => r.UpdatedAt, now), cancellationToken);
    }
}
