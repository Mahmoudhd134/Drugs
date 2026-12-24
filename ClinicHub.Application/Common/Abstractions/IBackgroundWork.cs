namespace ClinicHub.Application.Common.Abstractions;

/// <summary>
/// Work that runs with nobody pressing: every <see cref="Every"/>, one round after another, each in a scope of its own. The
/// caller is the system (<see cref="ISystemCaller"/>): nobody is signed in and no clinic is set, so a round enters each clinic it works in with
/// <see cref="IClinicScope.Use"/>. A round that throws is logged and the next one still runs.
/// </summary>
public interface IBackgroundWork
{
    TimeSpan Every { get; }

    /// <summary>Once, before the first round after the application started; tried again before the next round when it throws.</summary>
    Task StartAsync(CancellationToken cancellationToken) => Task.CompletedTask;

    Task RunAsync(CancellationToken cancellationToken);
}
