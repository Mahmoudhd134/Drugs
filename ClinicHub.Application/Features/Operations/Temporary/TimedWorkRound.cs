using ClinicHub.Application.Common.Abstractions;
using ClinicHub.Application.Common.Settings;
using ClinicHub.Application.Features.Operations.Contract;
using ClinicHub.Application.Features.Operations.Requests;
using ClinicHub.Application.Features.Platform.Contract;
using ClinicHub.Domain.Operations;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;

namespace ClinicHub.Application.Features.Operations.Temporary;

/// <summary>
/// Does what <see cref="TemporaryTimedRequests"/> was asked for, once its time came. Each task is taken, done and closed
/// before the next, in a scope of its own, so nothing of one clinic or of a failed task reaches the next one.
/// </summary>
internal sealed class TimedWorkRound(
    IAppDbContext db,
    IRequestRows rows,
    IClinicScope clinicScope,
    IServiceScopeFactory scopes,
    DeploymentSettings deployment,
    TimeProvider clock,
    ILogger<TimedWorkRound> logger) : IBackgroundWork
{
    private static readonly string Working = StateNames.NameOf(TimedState.Working);

    public TimeSpan Every => TimeSpan.FromMinutes(1);

    /// <summary>What still says "working" stopped with the last run of the application: nobody knows how far it went, so it isn't done again.</summary>
    public Task StartAsync(CancellationToken cancellationToken) =>
        CloseAsync(db.TimedTasks.IgnoreQueryFilters(), new TimedAnswer(TimedState.Failed, FailureKind.Interrupted), cancellationToken);

    public async Task RunAsync(CancellationToken cancellationToken)
    {
        var now = Now();
        while (await rows.TakeDueAsync(now, cancellationToken) is { } task)
        {
            var answer = await DoAsync(task, cancellationToken);
            using (clinicScope.Use(task.ClinicId))
                await CloseAsync(db.TimedTasks.Where(t => t.Id == task.Id), answer, cancellationToken);
        }
    }

    private async Task<TimedAnswer> DoAsync(TimedTask task, CancellationToken cancellationToken)
    {
        if (!deployment.IsTrialCopy)
            return new TimedAnswer(TimedState.Failed, FailureKind.NotAvailable);
        if (task.UsefulUntil <= Now())
            return new TimedAnswer(TimedState.Missed);
        try
        {
            await using var scope = scopes.CreateAsyncScope();
            var services = scope.ServiceProvider;
            services.GetRequiredService<ISystemCaller>().Enter();
            using var inClinic = services.GetRequiredService<IClinicScope>().Use(task.ClinicId);

            if (!await services.GetRequiredService<IOpenClinic>().IsOpenAsync(cancellationToken))
                return new TimedAnswer(TimedState.NoLongerNeeded);
            var work = services.GetServices<ITimedWork>().FirstOrDefault(w => w.Name == task.Work);
            if (work is null || !await work.IsStillNeededAsync(task.Subject, cancellationToken))
                return new TimedAnswer(TimedState.NoLongerNeeded);

            var result = await work.RunAsync(task.Subject, cancellationToken);
            if (result.IsSuccess)
                return new TimedAnswer(TimedState.Done);
            logger.LogWarning("Timed work {Work} was refused in clinic {ClinicId} (task {TaskId}): {ErrorCodes}",
                task.Work, task.ClinicId, task.Id, string.Join(", ", result.Errors.Select(e => e.Code)));
            return new TimedAnswer(TimedState.Failed, FailureKind.Refused);
        }
        catch (Exception exception) when (!cancellationToken.IsCancellationRequested)
        {
            // The type only: a message may hold what a log must not
            logger.LogError("Timed work {Work} failed in clinic {ClinicId} (task {TaskId}): {ExceptionType}",
                task.Work, task.ClinicId, task.Id, exception.GetType().FullName);
            return new TimedAnswer(TimedState.Failed, FailureKind.Fault);
        }
    }

    private Task<int> CloseAsync(IQueryable<TimedTask> tasks, TimedAnswer answer, CancellationToken cancellationToken)
    {
        var state = StateNames.NameOf(answer.State);
        var failure = StateNames.NameOf(answer.Failure);
        var now = Now();
        return tasks.Where(t => t.State == Working).ExecuteUpdateAsync(s => s
            .SetProperty(t => t.State, state)
            .SetProperty(t => t.Failure, failure)
            .SetProperty(t => t.UpdatedAt, now), cancellationToken);
    }

    private DateTime Now() => clock.GetUtcNow().UtcDateTime;
}
