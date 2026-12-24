using ClinicHub.Application.Common.Abstractions;
using ClinicHub.Application.Common.Text;
using ClinicHub.Application.Features.Access.Contract;
using ClinicHub.Domain.Access;
using Microsoft.EntityFrameworkCore;

namespace ClinicHub.Application.Features.Access.StaffMembers;

/// <summary>In the order of <see cref="NameOrder"/>.</summary>
internal sealed class ActiveStaff(IAppDbContext db) : IActiveStaff
{
    public Task<IReadOnlyList<StaffName>> ListAsync(CancellationToken cancellationToken = default) =>
        ReadAsync(db.Staff.Where(s => s.IsActive), cancellationToken);

    public Task<IReadOnlyList<StaffName>> ListWithStoppedAsync(CancellationToken cancellationToken = default) =>
        ReadAsync(db.Staff, cancellationToken);

    private static async Task<IReadOnlyList<StaffName>> ReadAsync(IQueryable<Staff> staff, CancellationToken cancellationToken) =>
        (await staff.AsNoTracking().Select(s => new StaffName(s.Id, s.FullName, s.IsActive)).ToListAsync(cancellationToken))
        .InNameOrder(s => s.FullName, s => s.StaffId);
}
