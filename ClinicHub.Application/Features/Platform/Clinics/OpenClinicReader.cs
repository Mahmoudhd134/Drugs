using ClinicHub.Application.Common.Abstractions;
using ClinicHub.Application.Features.Platform.Contract;
using ClinicHub.Domain.Platform;
using Microsoft.EntityFrameworkCore;

namespace ClinicHub.Application.Features.Platform.Clinics;

internal sealed class OpenClinicReader(IAppDbContext db, IClinicContext context) : IOpenClinic
{
    public async Task<bool> IsOpenAsync(CancellationToken cancellationToken = default)
    {
        var id = context.ClinicId;
        return id is not null
               && await db.Clinics.NotDeleted().AnyAsync(c => c.Id == id && c.Status == ClinicStatus.Active, cancellationToken);
    }
}
