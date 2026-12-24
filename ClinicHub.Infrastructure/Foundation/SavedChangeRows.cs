using ClinicHub.Application.Features.Foundation.Saving;
using ClinicHub.Domain.Foundation;

namespace ClinicHub.Infrastructure.Foundation;

/// <inheritdoc />
public sealed class SavedChangeRows : ISavedChangeRows
{
    public Task<bool> AddAsync(SavedChange change, CancellationToken cancellationToken = default) => throw new NotImplementedException();
}
