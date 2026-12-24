using ClinicHub.Application.Features.Foundation.Temporary;
using ClinicHub.Domain.Foundation;
using ClinicHub.Infrastructure.Database;
using Microsoft.EntityFrameworkCore;

namespace ClinicHub.Infrastructure.Foundation;

/// <inheritdoc />
/// <remarks>Written past the save interceptor, so the clinic is filled here.</remarks>
public sealed class FoundationRows(AppDbContext db) : IFoundationRows
{
    public Task PutWaitingAsync(FoundationEntry item, CancellationToken cancellationToken = default) =>
        db.Database.ExecuteSqlAsync($"""
            INSERT INTO "FoundationEntries" ("ClinicId", "Kind", "StaffId", "At", "Subject", "Data")
            VALUES ({ClinicId()}, 'waiting', {item.StaffId}, {item.At}, {item.Subject}, {item.Data}::jsonb)
            ON CONFLICT ("ClinicId", "Subject") WHERE "Kind" = 'waiting'
            DO UPDATE SET "StaffId" = EXCLUDED."StaffId", "At" = EXCLUDED."At", "Data" = EXCLUDED."Data"
            """, cancellationToken);

    public async Task<long?> AddApprovalAsync(FoundationEntry approval, CancellationToken cancellationToken = default)
    {
        var ids = await db.Database.SqlQuery<long>($"""
            INSERT INTO "FoundationEntries" ("ClinicId", "Kind", "State", "StaffId", "At", "Subject", "Data")
            VALUES ({ClinicId()}, 'approval', 'waiting', {approval.StaffId}, {approval.At}, {approval.Subject}, {approval.Data}::jsonb)
            ON CONFLICT ("ClinicId", "Subject") WHERE "Kind" = 'approval' AND "State" = 'waiting' DO NOTHING
            RETURNING "Id" AS "Value"
            """).ToListAsync(cancellationToken);
        return ids is [var id] ? id : null;
    }

    private int ClinicId() => db.ClinicId ?? throw new InvalidOperationException("Kept only for a clinic: no clinic in context.");
}
