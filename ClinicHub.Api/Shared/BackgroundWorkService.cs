using ClinicHub.Application.Common.Abstractions;
using ClinicHub.Application.Common.Settings;

namespace ClinicHub.Api.Shared;

/// <summary>
/// Runs one <see cref="IBackgroundWork"/> for as long as the application does: its first round at once, then one every
/// <see cref="IBackgroundWork.Every"/>, never two together. Does nothing when <c>Deployment:RunsBackgroundWork</c> is off.
/// </summary>
public sealed class BackgroundWorkService<TWork>(
    IServiceScopeFactory scopes,
    DeploymentSettings deployment,
    TimeProvider clock,
    ILogger<BackgroundWorkService<TWork>> logger) : BackgroundService
    where TWork : IBackgroundWork
{
    private bool started;

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        if (!deployment.RunsBackgroundWork)
            return;

        // The application doesn't wait for the first round to start answering
        await Task.Yield();
        BackgroundLogs.EnterRound();
        using var timer = new PeriodicTimer(EveryOfWork(), clock);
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

    private TimeSpan EveryOfWork()
    {
        using var scope = scopes.CreateScope();
        return WorkOf(scope.ServiceProvider).Every;
    }

    private async Task RunRoundAsync(CancellationToken stoppingToken)
    {
        try
        {
            await using var scope = scopes.CreateAsyncScope();
            scope.ServiceProvider.GetRequiredService<ISystemCaller>().Enter();
            var work = WorkOf(scope.ServiceProvider);
            if (!started)
                await work.StartAsync(stoppingToken);
            started = true;
            await work.RunAsync(stoppingToken);
        }
        catch (Exception exception) when (!stoppingToken.IsCancellationRequested)
        {
            // The type only: a message may hold what a log must not
            logger.LogError("A round of {Work} failed: {ExceptionType}", typeof(TWork).Name, exception.GetType().FullName);
        }
    }

    private static IBackgroundWork WorkOf(IServiceProvider services) => services.GetServices<IBackgroundWork>().OfType<TWork>().First();
}

public static class BackgroundWorkSetup
{
    /// <summary>One hosted service for each <see cref="IBackgroundWork"/> registered so far.</summary>
    public static IServiceCollection AddBackgroundWork(this IServiceCollection services)
    {
        foreach (var work in services.Where(s => s.ServiceType == typeof(IBackgroundWork)).Select(s => s.ImplementationType).ToList())
            services.AddSingleton(typeof(IHostedService), typeof(BackgroundWorkService<>).MakeGenericType(work));
        return services;
    }
}
