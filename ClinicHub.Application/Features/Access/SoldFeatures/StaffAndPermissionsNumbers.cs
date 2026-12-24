using ClinicHub.Application.Common.Abstractions;
using ClinicHub.Application.Features.Access.Contract;
using Microsoft.EntityFrameworkCore;

namespace ClinicHub.Application.Features.Access.SoldFeatures;

/// <summary>How many active staff members and jobs the clinic has: they stay as they are.</summary>
internal sealed class StaffAndPermissionsNumbers(IAppDbContext db) : IClosingNumbers
{
    public async Task<IReadOnlyDictionary<string, object>> ReadAsync(CancellationToken cancellationToken = default) => new Dictionary<string, object>
    {
        ["staff"] = await db.Staff.CountAsync(s => s.IsActive, cancellationToken),
        ["jobs"] = await db.Roles.CountAsync(cancellationToken),
    };
}
