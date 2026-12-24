using ClinicHub.Application.Common.Abstractions;
using ClinicHub.Application.Features.Access.Contract;
using Microsoft.EntityFrameworkCore;

namespace ClinicHub.Application.Features.Access.StaffMembers;

/// <inheritdoc />
internal sealed class StaffEntries(IAppDbContext db, TimeProvider clock) : IStaffEntries
{
    public async Task EnteredAsync(int staffId, CancellationToken cancellationToken = default)
    {
        var now = clock.GetUtcNow().UtcDateTime;
        // At login the request has no clinic yet, and in a switch it still has the one before. One statement, past the timestamps: the
        // staff member wasn't edited
        await db.Staff.IgnoreQueryFilters()
            .Where(s => s.Id == staffId && s.FirstEnteredAt == null)
            .ExecuteUpdateAsync(s => s.SetProperty(x => x.FirstEnteredAt, now), cancellationToken);
    }

    public Task<DateTime?> FirstAsync(int staffId, CancellationToken cancellationToken = default) =>
        db.Staff.Where(s => s.Id == staffId).Select(s => s.FirstEnteredAt).FirstOrDefaultAsync(cancellationToken);
}
