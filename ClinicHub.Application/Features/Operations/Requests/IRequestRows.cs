using ClinicHub.Domain.Operations;

namespace ClinicHub.Application.Features.Operations.Requests;

/// <summary>The writes of the requests' tables that must be one statement (implemented in Infrastructure).</summary>
public interface IRequestRows
{
    /// <summary>
    /// Adds the request, or answers false when the current clinic (or none) already has one with its module and key. When
    /// another transaction is adding the same one, waits for its end: false after its commit, added after its rollback.
    /// </summary>
    Task<bool> AddAsync(SendRequest request, CancellationToken cancellationToken = default);

    /// <inheritdoc cref="AddAsync(SendRequest, CancellationToken)" />
    Task<bool> AddAsync(TimedTask task, CancellationToken cancellationToken = default);

    /// <summary>
    /// Adds the task, or gives the one with its module and key everything of this one, whatever became of it. False when that
    /// one is being done, or is done and was due at the same time: nothing changes.
    /// </summary>
    Task<bool> ReplaceAsync(TimedTask task, CancellationToken cancellationToken = default);

    /// <summary>Takes the oldest waiting task of any clinic whose time has come and marks it as working; null when there is none. Two callers never get the same one.</summary>
    Task<TimedTask> TakeDueAsync(DateTime now, CancellationToken cancellationToken = default);
}
