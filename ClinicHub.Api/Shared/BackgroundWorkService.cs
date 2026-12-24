using ClinicHub.Application.Common.Abstractions;
using ClinicHub.Application.Common.Settings;

namespace ClinicHub.Api.Shared;

/// <summary>
/// Runs one <see cref="IBackgroundWork"/> for as long as the application does: its first round at once, then one every
/// <see cref="BackgroundWorkEntry.Every"/>, never two together. Does nothing when <c>Deployment:RunsBackgroundWork</c> is off.
/// </summary>
public sealed class BackgroundWorkService(
    BackgroundWorkEntry entry,
    IServiceScopeFactory scopes,
    DeploymentSettings deployment,
    TimeProvider clock,
    ILogger<BackgroundWorkService> logger) : BackgroundService
{
    private bool started;

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        if (!deployment.RunsBackgroundWork)
            return;

        // The application doesn't wait for the first round to start answering
        await Task.Yield();
        BackgroundLogs.EnterRound();
        using var timer = new PeriodicTimer(entry.Every, clock);
        try
        {
            do await RunRoundAsync(stoppingToken);
            while (await timer.WaitForNextTickAsync(stoppingToken));
        }
        catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
        {
            // The application stops
        }
    }

    private async Task RunRoundAsync(CancellationToken stoppingToken)
    {
        try
        {
            await using var scope = scopes.CreateAsyncScope();
            scope.ServiceProvider.GetRequiredService<ISystemCaller>().Enter();
            // Built here and alone: one that can't be fails its own round only
            var work = (IBackgroundWork)scope.ServiceProvider.GetRequiredService(entry.Work);
            if (!started)
                await work.StartAsync(stoppingToken);
            started = true;
            await work.RunAsync(stoppingToken);
        }
        catch (Exception exception) when (!stoppingToken.IsCancellationRequested)
        {
            // One line a round, and the type only: a message may hold what a log must not
            logger.LogError("A round of {Work} failed: {ExceptionType}", entry.Work.Name, exception.GetType().FullName);
        }
    }
}

public static class BackgroundWorkServices
{
    /// <summary>One hosted service for each work registered so far (<see cref="BackgroundWorkSetup"/>).</summary>
    public static IServiceCollection RunBackgroundWork(this IServiceCollection services)
    {
        foreach (var entry in services.BackgroundWorks())
            services.AddSingleton<IHostedService>(provider => ActivatorUtilities.CreateInstance<BackgroundWorkService>(provider, entry));
        return services;
    }
}
