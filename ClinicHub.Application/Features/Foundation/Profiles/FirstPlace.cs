using ClinicHub.Application.Common.Abstractions;
using ClinicHub.Application.Features.Foundation.Contract;
using ClinicHub.Domain.Foundation;
using Microsoft.EntityFrameworkCore;

namespace ClinicHub.Application.Features.Foundation.Profiles;

/// <inheritdoc />
internal sealed class FirstPlace(IAppDbContext db) : IFirstPlace
{
    public async Task MakeAsync(CancellationToken cancellationToken = default)
    {
        if (await db.ClinicPlaces.AnyAsync(p => p.IsFirst, cancellationToken))
            return;
        db.ClinicPlaces.Add(new ClinicPlace { IsFirst = true });
        await db.SaveChangesAsync(cancellationToken);
    }
}
