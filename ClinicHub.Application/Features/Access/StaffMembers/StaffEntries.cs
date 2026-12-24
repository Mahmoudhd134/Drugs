using ClinicHub.Application.Common.Abstractions;
using ClinicHub.Application.Features.Access.Contract;
using Microsoft.EntityFrameworkCore;

namespace ClinicHub.Application.Features.Access.StaffMembers;

/// <inheritdoc />
internal sealed class StaffEntries(IAppDbContext db, IAfterCommit afterCommit, TimeProvider clock) : IStaffEntries
{
    /// <remarks>
    /// After the commit of the login itself, so that it can neither fail nor wait for this in its transaction. One that is lost is kept by the
    /// next token, a few minutes later.
    /// </remarks>
    public Task EnteredAsync(int staffId, CancellationToken cancellationToken = default)
    {
        var now = clock.GetUtcNow().UtcDateTime;
        // At login the request has no clinic yet, and in a switch it still has the one before. One statement, past the timestamps: the staff
        // member wasn't edited. Of two at the same moment the second finds it written
        return afterCommit.AddAsync(token => db.Staff.IgnoreQueryFilters()
            .Where(s => s.Id == staffId && s.FirstEnteredAt == null)
            .ExecuteUpdateAsync(s => s.SetProperty(x => x.FirstEnteredAt, now), token));
    }

    public Task<DateTime?> FirstAsync(int staffId, CancellationToken cancellationToken = default) =>
        db.Staff.Where(s => s.Id == staffId).Select(s => s.FirstEnteredAt).FirstOrDefaultAsync(cancellationToken);
}
