using ClinicHub.Application.Common.Abstractions;
using ClinicHub.Application.Features.Access.Contract;
using ClinicHub.Domain.Access;
using Microsoft.EntityFrameworkCore;

namespace ClinicHub.Application.Features.Access.StaffMembers;

/// <summary>By name, then by id.</summary>
internal sealed class ActiveStaff(IAppDbContext db) : IActiveStaff
{
    public Task<IReadOnlyList<StaffName>> ListAsync(CancellationToken cancellationToken = default) =>
        ReadAsync(db.Staff.Where(s => s.IsActive), cancellationToken);

    public Task<IReadOnlyList<StaffName>> ListWithStoppedAsync(CancellationToken cancellationToken = default) =>
        ReadAsync(db.Staff, cancellationToken);

    private static async Task<IReadOnlyList<StaffName>> ReadAsync(IQueryable<Staff> staff, CancellationToken cancellationToken) =>
        await staff.AsNoTracking()
            .OrderBy(s => s.FullName).ThenBy(s => s.Id)
            .Select(s => new StaffName(s.Id, s.FullName, s.IsActive))
            .ToListAsync(cancellationToken);
}
