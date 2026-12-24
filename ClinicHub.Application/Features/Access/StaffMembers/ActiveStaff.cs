using ClinicHub.Application.Common.Abstractions;
using ClinicHub.Application.Features.Access.Contract;
using Microsoft.EntityFrameworkCore;

namespace ClinicHub.Application.Features.Access.StaffMembers;

/// <summary>By name, then by id.</summary>
internal sealed class ActiveStaff(IAppDbContext db) : IActiveStaff
{
    public async Task<IReadOnlyList<StaffName>> ListAsync(CancellationToken cancellationToken = default) =>
        await db.Staff.AsNoTracking()
            .Where(s => s.IsActive)
            .OrderBy(s => s.FullName).ThenBy(s => s.Id)
            .Select(s => new StaffName(s.Id, s.FullName))
            .ToListAsync(cancellationToken);
}
