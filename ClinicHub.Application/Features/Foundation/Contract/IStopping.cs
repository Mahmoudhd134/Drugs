using ClinicHub.Application.Common.Results;

namespace ClinicHub.Application.Features.Foundation.Contract;

/// <summary>May a thing be stopped or deleted, and where is it used? For now: stopped yes, without numbers; deleted no.</summary>
public interface IStopping
{
    Task<Result<StopAnswer>> AskAsync(string kind, string id, CancellationToken cancellationToken = default);
}

public sealed record StopAnswer(bool MayStop, bool MayDelete, IReadOnlyList<Sentence> UsedIn);
