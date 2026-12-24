using ClinicHub.Application.Common.Abstractions;
using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Foundation.Contract;
using ClinicHub.Application.Features.Foundation.Temporary;
using ClinicHub.Application.Features.Platform.Contract;
using Microsoft.EntityFrameworkCore;

namespace ClinicHub.Application.Features.Foundation.Profiles;

/// <inheritdoc />
internal sealed class ClinicProfileReader(ICurrentClinic clinic, IAppDbContext db) : IClinicProfile
{
    public async Task<Result<ClinicProfile>> GetAsync(CancellationToken cancellationToken = default)
    {
        if (!await clinic.IsTrialAsync(cancellationToken))
            return FoundationErrors.NotReleased;
        var written = await db.ClinicProfiles.AsNoTracking().Select(p => new { p.ShortName, p.Phone }).SingleOrDefaultAsync(cancellationToken);
        var places = await db.ClinicPlaces.AsNoTracking().Select(p => new { p.Id, p.Address, p.IsFirst }).ToListAsync(cancellationToken);
        var first = places.Single(p => p.IsFirst);
        return new ClinicProfile(written?.ShortName, written?.Phone, first.Address, places.Count, first.Id);
    }
}
