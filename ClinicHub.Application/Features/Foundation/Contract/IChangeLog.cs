using ClinicHub.Application.Common.Access;
using ClinicHub.Application.Common.Results;

namespace ClinicHub.Application.Features.Foundation.Contract;

/// <summary>The history of changes to the clinic's settings. For now kept and shown nowhere.</summary>
public interface IChangeLog
{
    /// <summary>In the transaction of the change itself: undone with it.</summary>
    Task<Result> AddAsync(SettingChange change, CancellationToken cancellationToken = default);
}

/// <param name="Line">Which setup line it belongs to.</param>
/// <param name="Subject">The setting's own thing: a service, a role.</param>
public sealed record SettingChange(Part Line, Subject Subject, Sentence What, string Before, string After);
