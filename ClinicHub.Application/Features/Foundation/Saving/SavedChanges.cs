using ClinicHub.Application.Common.Abstractions;
using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Foundation.Contract;
using ClinicHub.Application.Features.Foundation.Temporary;
using ClinicHub.Application.Features.Platform.Contract;
using ClinicHub.Domain.Common;
using ClinicHub.Domain.Foundation;
using Microsoft.EntityFrameworkCore;

namespace ClinicHub.Application.Features.Foundation.Saving;

/// <inheritdoc />
internal sealed class SavedChanges(
    ICurrentClinic clinic,
    IAppDbContext db,
    ISavedChangeRows rows,
    ITransactionRunner transaction,
    ICurrentUser currentUser,
    TimeProvider clock) : ISavedChanges
{
    public async Task<Result<SavedState>> SaveAsync(Subject subject, IReadOnlyList<PieceSeen> pieces, Guid operation, CancellationToken cancellationToken = default)
    {
        var text = FoundationGuard.TextOf(subject);
        Check(pieces, operation);
        if (!await clinic.IsTrialAsync(cancellationToken))
            return FoundationErrors.NotReleased;
        if (await IsSavedAsync())
            return SavedState.AlreadySaved;
        // Its own savepoint: of several pieces none stays when one is refused, whatever the caller does with the answer
        if (await transaction.RunAsync(token => TryTakeAsync(text, pieces, operation, token), taken => taken, cancellationToken))
            return SavedState.Saved;
        // The same press may have arrived twice at the same moment, and the other one was first. Asked only now that this one's own rows are gone
        return await IsSavedAsync() ? SavedState.AlreadySaved : FoundationErrors.ChangedByOther;

        Task<bool> IsSavedAsync() => db.SavedChangeRows.AnyAsync(c => c.Operation == operation && c.Subject == text, cancellationToken);
    }

    public async Task<IReadOnlyDictionary<string, int>> LastAsync(Subject subject, CancellationToken cancellationToken = default) =>
        await LastAsync(FoundationGuard.TextOf(subject), cancellationToken);

    public Task<bool> WasSavedAsync(Guid operation, CancellationToken cancellationToken = default) =>
        db.SavedChangeRows.AnyAsync(c => c.Operation == operation, cancellationToken);

    /// <summary>False when one of them isn't at the number that was seen.</summary>
    private async Task<bool> TryTakeAsync(string subject, IReadOnlyList<PieceSeen> pieces, Guid operation, CancellationToken cancellationToken)
    {
        var last = await LastAsync(subject, cancellationToken);
        if (pieces.Any(p => p.Seen != last.GetValueOrDefault(p.Piece)))
            return false;
        var at = clock.GetUtcNow().UtcDateTime;
        // Always in the same order, so two people with the same pieces never wait for each other
        foreach (var piece in pieces.OrderBy(p => p.Piece, StringComparer.Ordinal))
        {
            var change = new SavedChange
            {
                Subject = subject, Piece = piece.Piece, Number = piece.Seen + 1, Operation = operation, StaffId = currentUser.StaffId, At = at,
            };
            if (!await rows.AddAsync(change, cancellationToken))
                return false;
        }
        return true;
    }

    private async Task<Dictionary<string, int>> LastAsync(string subject, CancellationToken cancellationToken) =>
        await db.SavedChangeRows.Where(c => c.Subject == subject)
            .GroupBy(c => c.Piece).Select(g => new { Piece = g.Key, Last = g.Max(c => c.Number) })
            .ToDictionaryAsync(p => p.Piece, p => p.Last, cancellationToken);

    /// <summary>What only a mistake of the code can bring. A number is the person's: a wrong one is <c>changedByOther</c>.</summary>
    private static void Check(IReadOnlyList<PieceSeen> pieces, Guid operation)
    {
        if (pieces is null or { Count: 0 })
            throw new ArgumentException("Nothing is saved: no pieces.", nameof(pieces));
        if (pieces.Any(p => string.IsNullOrWhiteSpace(p.Piece) || p.Piece.Length > FieldLimits.CodeMaxLength))
            throw new ArgumentException($"A piece's name must be 1-{FieldLimits.CodeMaxLength} characters.", nameof(pieces));
        if (pieces.DistinctBy(p => p.Piece).Count() < pieces.Count)
            throw new ArgumentException("A piece is there twice.", nameof(pieces));
        if (operation == Guid.Empty)
            throw new ArgumentException("The operation is empty: the command's validator refuses it.", nameof(operation));
    }
}
