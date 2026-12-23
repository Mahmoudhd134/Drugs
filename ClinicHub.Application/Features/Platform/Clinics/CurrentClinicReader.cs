using ClinicHub.Application.Common.Abstractions;
using ClinicHub.Application.Features.Platform.Contract;
using Microsoft.EntityFrameworkCore;

namespace ClinicHub.Application.Features.Platform.Clinics;

/// <summary>Read once per clinic and request (scoped).</summary>
internal sealed class CurrentClinicReader(IAppDbContext db, IClinicContext context) : ICurrentClinic
{
    private CurrentClinic last;

    public async Task<CurrentClinic> GetAsync(CancellationToken cancellationToken = default)
    {
        if (context.ClinicId is not { } id)
            return null;
        // Background work goes from one clinic to another in one scope
        if (last?.Id != id)
            last = await db.Clinics.AsNoTracking().Where(c => c.Id == id)
                .Select(c => new CurrentClinic(c.Id, c.Name, c.IsTrial)).FirstOrDefaultAsync(cancellationToken);
        return last;
    }
}
