using ClinicHub.Application.Common.Results;

namespace ClinicHub.Application.Features.Foundation.Contract;

/// <summary>
/// The one rule for two people on one thing, and for a press that arrives twice. A thing is saved in pieces (a phone, a price): two
/// people on different pieces both save, and on one piece the second is told. A command calls it before it changes anything, in its transaction.
/// </summary>
public interface ISavedChanges
{
    /// <summary>
    /// Takes the next number of each piece, all of them or none. <c>changedByOther</c> when one was changed since this person read it, also at the
    /// same moment. <see cref="SavedState.AlreadySaved"/>: this operation was saved before, so the command changes nothing and answers with what is there.
    /// </summary>
    Task<Result<SavedState>> SaveAsync(Subject subject, IReadOnlyList<PieceSeen> pieces, Guid operation, CancellationToken cancellationToken = default);

    /// <summary>The last number of each piece that was ever changed: what a page reads with the values, and sends back.</summary>
    Task<IReadOnlyDictionary<string, int>> LastAsync(Subject subject, CancellationToken cancellationToken = default);

    /// <summary>"Was it saved?", for a page that got no answer.</summary>
    Task<bool> WasSavedAsync(Guid operation, CancellationToken cancellationToken = default);
}

/// <param name="Piece">The module's own name of it, at most 50 characters.</param>
/// <param name="Seen">The number the person had open; 0 = it was never changed.</param>
public sealed record PieceSeen(string Piece, int Seen);

public enum SavedState
{
    Saved,
    AlreadySaved,
}
