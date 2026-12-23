using ClinicHub.Application.Features.Operations.Requests;
using ClinicHub.Domain.Operations;
using ClinicHub.Infrastructure.Database;
using Microsoft.EntityFrameworkCore;

namespace ClinicHub.Infrastructure.Operations;

/// <inheritdoc />
/// <remarks>Written past the save interceptor, so the clinic and the times are filled here.</remarks>
public sealed class RequestRows(AppDbContext db, TimeProvider clock) : IRequestRows
{
    public async Task<bool> AddAsync(SendRequest request, CancellationToken cancellationToken = default)
    {
        var now = clock.GetUtcNow().UtcDateTime;
        return await db.Database.ExecuteSqlAsync($"""
            INSERT INTO "SendRequests" ("ClinicId", "Module", "Key", "IsCode", "State", "Failure", "UsefulUntil", "CreatedAt", "UpdatedAt")
            VALUES ({db.ClinicId}, {request.Module}, {request.Key}, {request.IsCode}, {request.State}, {request.Failure}, {request.UsefulUntil}, {now}, {now})
            ON CONFLICT ("ClinicId", "Module", "Key") DO NOTHING
            """, cancellationToken) == 1;
    }

    public async Task<bool> AddAsync(TimedTask task, CancellationToken cancellationToken = default)
    {
        var clinicId = db.ClinicId ?? throw new InvalidOperationException("Something can be asked for a time only in a clinic: no clinic in context.");
        var now = clock.GetUtcNow().UtcDateTime;
        return await db.Database.ExecuteSqlAsync($"""
            INSERT INTO "TimedTasks" ("ClinicId", "Module", "Key", "Work", "Subject", "DueAt", "UsefulUntil", "State", "Failure", "CreatedAt", "UpdatedAt")
            VALUES ({clinicId}, {task.Module}, {task.Key}, {task.Work}, {task.Subject}, {task.DueAt}, {task.UsefulUntil}, {task.State}, {task.Failure}, {now}, {now})
            ON CONFLICT ("ClinicId", "Module", "Key") DO NOTHING
            """, cancellationToken) == 1;
    }

    public async Task<TimedTask> TakeDueAsync(DateTime now, CancellationToken cancellationToken = default)
    {
        // Every clinic's rows: nobody is signed in, and the work itself then runs in the row's clinic
        var taken = await db.TimedTasks.FromSql($"""
            UPDATE "TimedTasks" SET "State" = 'working', "UpdatedAt" = {clock.GetUtcNow().UtcDateTime}
            WHERE "Id" = (
                SELECT "Id" FROM "TimedTasks" WHERE "State" = 'waitingForItsTime' AND "DueAt" <= {now}
                ORDER BY "DueAt", "Id" LIMIT 1 FOR UPDATE SKIP LOCKED)
            RETURNING *
            """).IgnoreQueryFilters().AsNoTracking().ToListAsync(cancellationToken);
        return taken.SingleOrDefault();
    }
}
