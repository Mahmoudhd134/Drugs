namespace ClinicHub.Application.Common.Abstractions;

/// <summary>
/// Work that runs with nobody pressing, one round after another, each in a scope of its own. Registered with its interval in
/// <c>AddApplication</c>: <c>services.AddBackgroundWork&lt;TWork&gt;(every)</c>. The
/// caller is the system (<see cref="ISystemCaller"/>): nobody is signed in and no clinic is set, so a round enters each clinic it works in with
/// <see cref="IClinicScope.Use"/>. A round that throws, or a work that can't be built, is logged; its next round and the other works still run.
/// </summary>
public interface IBackgroundWork
{
    /// <summary>Once, before the first round after the application started; tried again before the next round when it throws.</summary>
    Task StartAsync(CancellationToken cancellationToken) => Task.CompletedTask;

    Task RunAsync(CancellationToken cancellationToken);
}
