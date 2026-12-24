using ClinicHub.Application.Common.Abstractions;
using ClinicHub.Application.Features.Operations.Contract;
using ClinicHub.IntegrationTests.Access;
using ClinicHub.IntegrationTests.Harness.Builders;
using ClinicHub.IntegrationTests.Harness.Hosting;
using Microsoft.Extensions.DependencyInjection;
using Shouldly;

namespace ClinicHub.IntegrationTests.Operations.TestHost;

/// <summary>Small helpers of the operations tests.</summary>
internal static class OperationsKit
{
    /// <summary>Only for a call that would otherwise never end.</summary>
    public static readonly TimeSpan Patience = TimeSpan.FromSeconds(30);

    public static T Get<T>(this IServiceProvider services) => services.GetRequiredService<T>();

    public static DateTime Now(this ClinicHubFactory app) => app.Clock.GetUtcNow().UtcDateTime;

    /// <summary>A mark nobody else uses.</summary>
    public static RequestKey NewKey(string module = "examples") => new(module, $"example:{Unique.Next()}");

    /// <summary>One caller of the app: a scope of its own, in the clinic when given.</summary>
    public static async Task<T> InScopeAsync<T>(this ClinicHubFactory app, int? clinicId, Func<IServiceProvider, Task<T>> act)
    {
        await using var scope = app.Services.CreateAsyncScope();
        using var _ = clinicId is { } id ? scope.ServiceProvider.Get<IClinicScope>().Use(id) : null;
        return await act(scope.ServiceProvider);
    }

    public static Task InScopeAsync(this ClinicHubFactory app, int? clinicId, Func<IServiceProvider, Task> act) =>
        app.InScopeAsync(clinicId, async services =>
        {
            await act(services);
            return true;
        });

    /// <summary>One round of the background work, as its hosted services do it (off in the tests): each work in a new scope, with no clinic.</summary>
    /// <param name="stopping">The application stops.</param>
    public static Task RunBackgroundRoundAsync(this ClinicHubFactory app, CancellationToken stopping = default) => app.ForEachBackgroundWorkAsync(work => work.RunAsync(stopping));

    private static async Task ForEachBackgroundWorkAsync(this ClinicHubFactory app, Func<IBackgroundWork, Task> act)
    {
        var works = app.Services.GetServices<BackgroundWorkEntry>().ToList();
        works.ShouldNotBeEmpty("no background work is registered: nothing does the timed work");
        foreach (var entry in works)
            await app.InScopeAsync(null, services => act((IBackgroundWork)services.GetRequiredService(entry.Work)));
    }

    /// <summary>Moves the clock second by second until <paramref name="call"/> ends: whatever it waits for by the clock may begin a moment after the test looks.</summary>
    public static async Task PassUntilAsync(this ClinicHubFactory app, Task call, string what)
    {
        for (var tries = 0; !call.IsCompleted; tries++)
        {
            tries.ShouldBeLessThan(300, what);
            app.Clock.Advance(TimeSpan.FromSeconds(1));
            await Task.WhenAny(call, Task.Delay(20));
        }
        await call;
    }

    /// <summary>Waits for <paramref name="moment"/> inside <paramref name="call"/>; a call that ends before it shows its own error.</summary>
    public static async Task UntilAsync(this Task call, Task moment, string what)
    {
        await Task.WhenAny(call, moment).WaitAsync(Patience, what);
        if (!moment.IsCompleted)
            await call;
        await moment.WaitAsync(Patience, what);
    }
}
