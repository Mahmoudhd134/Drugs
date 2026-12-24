using ClinicHub.Application.Common.Abstractions;
using ClinicHub.Application.Common.Settings;
using ClinicHub.Application.Features.Operations.Contract;
using ClinicHub.Application.Features.Operations.Requests;
using ClinicHub.Domain.Operations;
using Microsoft.EntityFrameworkCore;

namespace ClinicHub.Application.Features.Operations.Temporary;

/// <summary>The answer until the mechanism exists; replacing it is one registration. <see cref="TimedWorkRound"/> does the work.</summary>
internal sealed class TemporaryTimedRequests(IAppDbContext db, IRequestRows rows, DeploymentSettings deployment) : ITimedRequests
{
    public async Task<TimedAnswer> AskAsync(TimedRequest request, CancellationToken cancellationToken = default)
    {
        RequestKeyGuard.Check(request.Key);
        var answer = deployment.IsTrialCopy
            ? new TimedAnswer(TimedState.WaitingForItsTime)
            : new TimedAnswer(TimedState.Failed, FailureKind.NotAvailable);
        var isNew = await rows.AddAsync(new TimedTask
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
        return isNew ? answer : await GetAsync(request.Key, cancellationToken);
    }

    public async Task<TimedAnswer> GetAsync(RequestKey key, CancellationToken cancellationToken = default)
    {
        RequestKeyGuard.Check(key);
        var row = await db.TimedTasks.AsNoTracking().Where(t => t.Module == key.Module && t.Key == key.Key)
            .Select(t => new { t.State, t.Failure }).SingleOrDefaultAsync(cancellationToken);
        return row is null ? null : new TimedAnswer(StateNames.Read<TimedState>(row.State), StateNames.ReadOrNull<FailureKind>(row.Failure));
    }
}
