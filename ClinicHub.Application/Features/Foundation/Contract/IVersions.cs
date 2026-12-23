using ClinicHub.Application.Common.Results;

namespace ClinicHub.Application.Features.Foundation.Contract;

/// <summary>Draft, publish and earlier versions of one thing. For now: numbers that rise by one, with no going back.</summary>
public interface IVersions
{
    /// <summary>Keeps the draft; <paramref name="seen"/> is the last change this person knew (<see cref="Draft.ChangedAt"/>), else <c>changedByOther</c>.</summary>
    Task<Result<Draft>> SaveDraftAsync(VersionedThing thing, string content, DateTime? seen, CancellationToken cancellationToken = default);
    /// <summary>Null when there is no draft.</summary>
    Task<Result<Draft>> GetDraftAsync(VersionedThing thing, CancellationToken cancellationToken = default);
    /// <summary>The draft becomes the newest version; its number comes back.</summary>
    Task<Result<int>> PublishAsync(VersionedThing thing, CancellationToken cancellationToken = default);
    /// <summary>The newest published version, or the one with this number. Null when there is none; never a draft.</summary>
    Task<Result<PublishedVersion>> GetPublishedAsync(VersionedThing thing, int? number = null, CancellationToken cancellationToken = default);
}

public sealed record VersionedThing(string Kind, string Id);
/// <param name="Content">JSON of the module's own shape.</param>
public sealed record Draft(string Content, DateTime ChangedAt);
public sealed record PublishedVersion(int Number, string Content, DateTime PublishedAt);
