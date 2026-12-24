using ClinicHub.Application.Common.Abstractions;
using ClinicHub.Application.Common.Settings;
using ClinicHub.Application.Features.Operations.Contract;
using ClinicHub.Application.Features.Operations.Requests;
using ClinicHub.Domain.Operations;
using Microsoft.EntityFrameworkCore;

namespace ClinicHub.Application.Features.Operations.Temporary;

/// <summary>The answer until the mechanism exists; replacing it is one registration. <see cref="TimedWorkRound"/> does the work.</summary>
internal sealed class TemporaryTimedRequests(IAppDbContext db, IRequestRows rows, DeploymentSettings deployment, TimeProvider clock) : ITimedRequests
{
    public Task<TimedAnswer> AskAsync(TimedRequest request, CancellationToken cancellationToken = default) =>
        SaveAsync(request, rows.AddAsync, cancellationToken);

    public Task<TimedAnswer> ReplaceAsync(TimedRequest request, CancellationToken cancellationToken = default) =>
        SaveAsync(request, rows.ReplaceAsync, cancellationToken);

    public async Task<TimedAnswer> CancelAsync(RequestKey key, CancellationToken cancellationToken = default)
    {
        RequestKeyGuard.Check(key);
        var waiting = StateNames.NameOf(TimedState.WaitingForItsTime);
        var cancelled = StateNames.NameOf(TimedState.NoLongerNeeded);
        var now = clock.GetUtcNow().UtcDateTime;
        // One statement: a round that took it first keeps it
        await db.TimedTasks.Where(t => t.Module == key.Module && t.Key == key.Key && t.State == waiting)
            .ExecuteUpdateAsync(s => s.SetProperty(t => t.State, cancelled).SetProperty(t => t.UpdatedAt, now), cancellationToken);
        return await GetAsync(key, cancellationToken);
    }

    public async Task<TimedAnswer> GetAsync(RequestKey key, CancellationToken cancellationToken = default)
    {
        RequestKeyGuard.Check(key);
        var row = await db.TimedTasks.AsNoTracking().Where(t => t.Module == key.Module && t.Key == key.Key)
            .Select(t => new { t.State, t.Failure }).SingleOrDefaultAsync(cancellationToken);
        return row is null ? null : new TimedAnswer(StateNames.Read<TimedState>(row.State), StateNames.ReadOrNull<FailureKind>(row.Failure));
    }

    /// <param name="save">False when another state stands.</param>
    private async Task<TimedAnswer> SaveAsync(TimedRequest request, Func<TimedTask, CancellationToken, Task<bool>> save, CancellationToken cancellationToken)
    {
        RequestKeyGuard.Check(request.Key);
        var answer = deployment.IsTrialCopy
            ? new TimedAnswer(TimedState.WaitingForItsTime)
            : new TimedAnswer(TimedState.Failed, FailureKind.NotAvailable);
        var isSaved = await save(new TimedTask
        {
            Module = request.Key.Module,
            Key = request.Key.Key,
            Work = request.Work,
            Subject = request.Subject,
            DueAt = request.DueAt,
            UsefulUntil = request.UsefulUntil,
            State = StateNames.NameOf(answer.State),
            Failure = StateNames.NameOf(answer.Failure),
        }, cancellationToken);
        return isSaved ? answer : await GetAsync(request.Key, cancellationToken);
    }
}
