using ClinicHub.Domain.Foundation;

namespace ClinicHub.Application.Features.Foundation.Saving;

/// <summary>The write of <c>SavedChanges</c> that must be one statement (implemented in Infrastructure): in the current clinic, saved at once.</summary>
public interface ISavedChangeRows
{
    /// <summary>
    /// Adds the row, or answers false when its number or its operation is there already. When another transaction is adding the same, waits for its end.
    /// </summary>
    Task<bool> AddAsync(SavedChange change, CancellationToken cancellationToken = default);
}
