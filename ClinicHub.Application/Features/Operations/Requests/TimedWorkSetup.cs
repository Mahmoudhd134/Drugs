using ClinicHub.Application.Features.Operations.Contract;
using ClinicHub.Domain.Common;
using Microsoft.Extensions.DependencyInjection;

namespace ClinicHub.Application.Features.Operations.Requests;

/// <summary>A registered timed work: its name is known without building it.</summary>
internal sealed record TimedWorkEntry(string Name);

/// <summary>How a module's <see cref="ITimedWork"/> is registered (in <c>AddApplication</c>). A mistake throws there, when the application starts.</summary>
public static class TimedWorkSetup
{
    /// <param name="name">What <see cref="TimedRequest.Work"/> names it by; it stays in rows, so it never changes.</param>
    public static IServiceCollection AddTimedWork<TWork>(this IServiceCollection services, string name) where TWork : class, ITimedWork
    {
        if (string.IsNullOrWhiteSpace(name) || name.Length > FieldLimits.CodeMaxLength)
            throw new ArgumentException($"{typeof(TWork).Name}: a timed work's name must be 1-{FieldLimits.CodeMaxLength} characters.", nameof(name));
        if (services.Any(s => !s.IsKeyedService && s.ImplementationInstance is TimedWorkEntry entry && entry.Name == name))
            throw new InvalidOperationException($"{typeof(TWork).Name}: another timed work is already registered as '{name}'.");
        return services.AddKeyedScoped<ITimedWork, TWork>(name).AddSingleton(new TimedWorkEntry(name));
    }
}
