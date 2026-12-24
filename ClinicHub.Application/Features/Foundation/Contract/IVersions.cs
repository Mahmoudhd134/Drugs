using ClinicHub.Application.Common.Results;

namespace ClinicHub.Application.Features.Foundation.Contract;

/// <summary>Draft, publish and earlier versions of one thing. For now: numbers that rise by one, with no going back.</summary>
public interface IVersions
{
    /// <summary>Keeps the draft. <paramref name="seen"/> is what this person had open; anything newer by now is <c>changedByOther</c>.</summary>
    Task<Result<Draft>> SaveDraftAsync(Subject thing, string content, SeenVersion seen, CancellationToken cancellationToken = default);
    /// <summary>Null when there is no draft.</summary>
    Task<Result<Draft>> GetDraftAsync(Subject thing, CancellationToken cancellationToken = default);
    /// <summary>
    /// The draft becomes the newest version; its number comes back. Only the draft in <paramref name="seen"/>, the one this
    /// person had open or just saved: changed since, published already or never seen, it is <c>changedByOther</c>.
    /// </summary>
    Task<Result<int>> PublishAsync(Subject thing, SeenVersion seen, CancellationToken cancellationToken = default);
    /// <summary>The newest published version, or the one with this number. Null when there is none; never a draft.</summary>
    Task<Result<PublishedVersion>> GetPublishedAsync(Subject thing, int? number = null, CancellationToken cancellationToken = default);
}

/// <summary>What a person had open when they began to change it: a draft, else a published version, else nothing.</summary>
/// <param name="DraftChangedAt">The draft's <see cref="Draft.ChangedAt"/>; null = there was no draft.</param>
/// <param name="PublishedNumber">The newest published number there was; null = nothing was published. With a draft it isn't asked: the draft says enough.</param>
public sealed record SeenVersion(DateTime? DraftChangedAt, int? PublishedNumber);

/// <param name="Content">JSON of the module's own shape.</param>
public sealed record Draft(string Content, DateTime ChangedAt);
public sealed record PublishedVersion(int Number, string Content, DateTime PublishedAt);
