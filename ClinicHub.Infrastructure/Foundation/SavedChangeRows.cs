using ClinicHub.Application.Features.Foundation.Saving;
using ClinicHub.Domain.Foundation;
using ClinicHub.Infrastructure.Database;
using Microsoft.EntityFrameworkCore;

namespace ClinicHub.Infrastructure.Foundation;

/// <inheritdoc />
/// <remarks>Written past the save interceptor, so the clinic is filled here.</remarks>
public sealed class SavedChangeRows(AppDbContext db) : ISavedChangeRows
{
    public async Task<bool> AddAsync(SavedChange change, CancellationToken cancellationToken = default) =>
        // Without a target: both unique indexes, the number's and the operation's
        await db.Database.ExecuteSqlAsync($"""
            INSERT INTO "SavedChanges" ("ClinicId", "Subject", "Piece", "Number", "Operation", "StaffId", "At")
            VALUES ({ClinicId()}, {change.Subject}, {change.Piece}, {change.Number}, {change.Operation}, {change.StaffId}, {change.At})
            ON CONFLICT DO NOTHING
            """, cancellationToken) == 1;

    private int ClinicId() => db.ClinicId ?? throw new InvalidOperationException("Kept only for a clinic: no clinic in context.");
}
