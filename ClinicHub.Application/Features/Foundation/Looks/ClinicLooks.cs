using ClinicHub.Application.Common.Abstractions;
using ClinicHub.Application.Features.Foundation.Contract;
using Microsoft.EntityFrameworkCore;

namespace ClinicHub.Application.Features.Foundation.Looks;

internal sealed class ClinicLooks(IAppDbContext db, IClinicScope scope) : IClinicLooks
{
    public async Task<ChosenLook> GetAsync(int clinicId, CancellationToken cancellationToken = default)
    {
        // At login the request has no clinic, and in a switch it still has the one before
        using (scope.Use(clinicId))
            return await db.ClinicLooks.AsNoTracking()
                .Select(l => new ChosenLook(l.Theme, l.Color, l.LogoId))
                .FirstOrDefaultAsync(cancellationToken);
    }
}
