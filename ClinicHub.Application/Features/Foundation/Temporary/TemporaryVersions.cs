using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Foundation.Contract;

namespace ClinicHub.Application.Features.Foundation.Temporary;

/// <summary>The answer until the mechanism exists; replacing it is one registration.</summary>
internal sealed class TemporaryVersions : IVersions
{
    public Task<Result<Draft>> SaveDraftAsync(VersionedThing thing, string content, DateTime? seen, CancellationToken cancellationToken = default) =>
        throw new NotImplementedException();

    public Task<Result<Draft>> GetDraftAsync(VersionedThing thing, CancellationToken cancellationToken = default) =>
        throw new NotImplementedException();

    public Task<Result<int>> PublishAsync(VersionedThing thing, CancellationToken cancellationToken = default) =>
        throw new NotImplementedException();

    public Task<Result<PublishedVersion>> GetPublishedAsync(VersionedThing thing, int? number = null, CancellationToken cancellationToken = default) =>
        throw new NotImplementedException();
}
