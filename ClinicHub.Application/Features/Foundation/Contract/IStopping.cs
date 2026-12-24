using ClinicHub.Application.Common.Results;

namespace ClinicHub.Application.Features.Foundation.Contract;

/// <summary>
/// May a thing be stopped or deleted, and where is it used? Whoever uses it says so at <see cref="IUsedIn"/>. For now: stopped
/// yes, unless a use blocks it or a module couldn't answer; deleted no.
/// </summary>
public interface IStopping
{
    Task<Result<StopAnswer>> AskAsync(Subject thing, CancellationToken cancellationToken = default);
}

/// <param name="UsedIn">The modules that use it, and those that couldn't say.</param>
public sealed record StopAnswer(bool MayStop, bool MayDelete, IReadOnlyList<AnnouncedByModule<Use>> UsedIn);
