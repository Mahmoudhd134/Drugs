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
public sealed record SettingChange(Part Line, string Subject, Sentence What, string Before, string After);
