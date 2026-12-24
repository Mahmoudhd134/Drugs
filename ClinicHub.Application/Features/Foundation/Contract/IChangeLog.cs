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
/// <param name="Values">What was saved together, each value from and to: one line of the history.</param>
public sealed record SettingChange(Part Line, Subject Subject, Sentence What, IReadOnlyList<ChangedValue> Values);

/// <param name="Name">What the value is called; null when the change has one value and its sentence says it.</param>
/// <param name="Before">Null = there was none.</param>
/// <param name="After">Null = it was cleared.</param>
public sealed record ChangedValue(Sentence Name, string Before, string After);
