using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Foundation.Contract;

namespace ClinicHub.Application.Features.Foundation.Saving;

/// <inheritdoc />
internal sealed class SavedChanges : ISavedChanges
{
    public Task<Result<SavedState>> SaveAsync(Subject subject, IReadOnlyList<PieceSeen> pieces, Guid operation, CancellationToken cancellationToken = default) =>
        throw new NotImplementedException();

    public Task<IReadOnlyDictionary<string, int>> LastAsync(Subject subject, CancellationToken cancellationToken = default) => throw new NotImplementedException();

    public Task<bool> WasSavedAsync(Guid operation, CancellationToken cancellationToken = default) => throw new NotImplementedException();
}
