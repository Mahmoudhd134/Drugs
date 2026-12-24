using Microsoft.Extensions.DependencyInjection;

namespace ClinicHub.Application.Common.Abstractions;

/// <summary>One registered work: whoever runs it knows its interval without building it.</summary>
/// <param name="Work">The class, registered as itself: it is built alone, for each round.</param>
public sealed record BackgroundWorkEntry(Type Work, TimeSpan Every);

public static class BackgroundWorkSetup
{
    /// <summary>A mistake throws here, when the application starts.</summary>
    public static IServiceCollection AddBackgroundWork<TWork>(this IServiceCollection services, TimeSpan every) where TWork : class, IBackgroundWork
    {
        ArgumentOutOfRangeException.ThrowIfLessThanOrEqual(every, TimeSpan.Zero);
        if (services.BackgroundWorks().Any(entry => entry.Work == typeof(TWork)))
            throw new InvalidOperationException($"{typeof(TWork).Name} is registered twice.");
        return services.AddScoped<TWork>().AddSingleton(new BackgroundWorkEntry(typeof(TWork), every));
    }

    /// <summary>Every work registered so far. One registered as any other service would never run: it throws.</summary>
    public static IReadOnlyList<BackgroundWorkEntry> BackgroundWorks(this IServiceCollection services)
    {
        if (services.Any(s => s.ServiceType == typeof(IBackgroundWork)))
            throw new InvalidOperationException($"An {nameof(IBackgroundWork)} is registered without its interval: use {nameof(AddBackgroundWork)}.");
        return services.Where(s => !s.IsKeyedService).Select(s => s.ImplementationInstance).OfType<BackgroundWorkEntry>().ToList();
    }
}
