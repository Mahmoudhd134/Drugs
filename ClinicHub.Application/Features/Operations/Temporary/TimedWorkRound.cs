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
/// <remarks>
/// What a task saved and its "done" are one transaction. So a task that was given up in the meantime (too long, or another running copy found it interrupted)
/// finds its row closed, and what it saved is rolled back, however late it ends.
/// </remarks>
internal sealed class TimedWorkRound(
    IAppDbContext db,
    IRequestRows rows,
    IClinicScope clinicScope,
    IServiceScopeFactory scopes,
    DeploymentSettings deployment,
    TimeProvider clock,
    ILogger<TimedWorkRound> logger) : IBackgroundWork
{
    /// <summary>More than the longest run, so whoever runs the task closes it first.</summary>
    private static readonly TimeSpan GivenUpAfter = ITimedWork.Longest + TimeSpan.FromMinutes(1);

    private static readonly string Working = StateNames.NameOf(TimedState.Working);

    public async Task RunAsync(CancellationToken cancellationToken)
    {
        await CloseInterruptedAsync(cancellationToken);
        var now = Now();
        while (true)
        {
            cancellationToken.ThrowIfCancellationRequested();
            // Without the token: a task that was taken is also closed
            if (await rows.TakeDueAsync(now, CancellationToken.None) is not { } task)
                return;
            var answer = await DoWithinLimitAsync(task, cancellationToken);
            using (clinicScope.Use(task.ClinicId))
                await CloseAsync(Taken(db, task), answer);
        }
    }

    /// <summary>The application that ran it stopped: nobody knows how far it went, so it isn't done again.</summary>
    private Task CloseInterruptedAsync(CancellationToken cancellationToken)
    {
        cancellationToken.ThrowIfCancellationRequested();
        var givenUp = Now() - GivenUpAfter;
        return CloseAsync(db.TimedTasks.IgnoreQueryFilters().Where(t => t.UpdatedAt < givenUp), new TimedAnswer(TimedState.Failed, FailureKind.Interrupted));
    }

    private async Task<TimedAnswer> DoWithinLimitAsync(TimedTask task, CancellationToken stopping)
    {
        if (!deployment.IsTrialCopy)
            return new TimedAnswer(TimedState.Failed, FailureKind.NotAvailable);
        if (task.UsefulUntil <= Now())
            return new TimedAnswer(TimedState.Missed);

        var start = clock.GetTimestamp();
        using var limit = new CancellationTokenSource(ITimedWork.Longest, clock);
        using var ends = CancellationTokenSource.CreateLinkedTokenSource(limit.Token, stopping);
        try
        {
            // On a thread of its own and not waited for past its time: it may never look at the token
            return await Task.Run(() => DoAsync(task, ends.Token), CancellationToken.None).WaitAsync(ITimedWork.Longest, clock, CancellationToken.None);
        }
        catch (Exception exception)
        {
            var failure = clock.GetElapsedTime(start) >= ITimedWork.Longest ? FailureKind.TookTooLong
                : stopping.IsCancellationRequested ? FailureKind.Interrupted : FailureKind.Fault;
            // The type only: a message may hold what a log must not
            logger.LogError("Timed work {Work} failed in clinic {ClinicId} (task {TaskId}), {Failure}: {ExceptionType}",
                task.Work, task.ClinicId, task.Id, failure, exception.GetType().FullName);
            return new TimedAnswer(TimedState.Failed, failure);
        }
        finally
        {
            await limit.EndAsync();
        }
    }

    private async Task<TimedAnswer> DoAsync(TimedTask task, CancellationToken cancellationToken)
    {
        await using var scope = scopes.CreateAsyncScope();
        var services = scope.ServiceProvider;
        services.GetRequiredService<ISystemCaller>().Enter();
        using var inClinic = services.GetRequiredService<IClinicScope>().Use(task.ClinicId);

        if (!await services.GetRequiredService<IOpenClinic>().IsOpenAsync(cancellationToken))
            return new TimedAnswer(TimedState.NoLongerNeeded);
        // Only the one asked for is built: another module's that can't be is no concern of this task
        if (!services.GetRequiredService<IServiceProviderIsKeyedService>().IsKeyedService(typeof(ITimedWork), task.Work))
        {
            logger.LogWarning("No timed work is registered as {Work} any more: task {TaskId} in clinic {ClinicId} is no longer needed", task.Work, task.Id, task.ClinicId);
            return new TimedAnswer(TimedState.NoLongerNeeded);
        }
        var work = services.GetRequiredKeyedService<ITimedWork>(task.Work);
        if (!await work.IsStillNeededAsync(task.Subject, cancellationToken))
            return new TimedAnswer(TimedState.NoLongerNeeded);

        var own = services.GetRequiredService<IAppDbContext>();
        var done = new TimedAnswer(TimedState.Done);
        // Only the work gets the token: once it ended well, its commit isn't cut off by a stop
        return await services.GetRequiredService<ITransactionRunner>().RunAsync(async _ =>
        {
            var result = await work.RunAsync(task.Subject, cancellationToken);
            if (result.IsSuccess)
                // Given up in the meantime: none is closed, and what the work saved goes with it
                return await CloseAsync(Taken(own, task), done) == 1 ? done : new TimedAnswer(TimedState.Failed, FailureKind.TookTooLong);
            logger.LogWarning("Timed work {Work} was refused in clinic {ClinicId} (task {TaskId}): {ErrorCodes}",
                task.Work, task.ClinicId, task.Id, string.Join(", ", result.Errors.Select(e => e.Code)));
            return new TimedAnswer(TimedState.Failed, FailureKind.Refused);
        }, answer => answer.State == TimedState.Done, CancellationToken.None);
    }

    /// <summary>The row as this round took it: one that was closed, or taken again since, isn't it any more.</summary>
    private static IQueryable<TimedTask> Taken(IAppDbContext db, TimedTask task) =>
        db.TimedTasks.Where(t => t.Id == task.Id && t.UpdatedAt == task.UpdatedAt);

    /// <summary>Without a token: the end of a task is written also when the application stops.</summary>
    private Task<int> CloseAsync(IQueryable<TimedTask> tasks, TimedAnswer answer)
    {
        var state = StateNames.NameOf(answer.State);
        var failure = StateNames.NameOf(answer.Failure);
        var now = Now();
        return tasks.Where(t => t.State == Working).ExecuteUpdateAsync(s => s
            .SetProperty(t => t.State, state)
            .SetProperty(t => t.Failure, failure)
            .SetProperty(t => t.UpdatedAt, now), CancellationToken.None);
    }

    private DateTime Now() => clock.GetUtcNow().UtcDateTime;
}
