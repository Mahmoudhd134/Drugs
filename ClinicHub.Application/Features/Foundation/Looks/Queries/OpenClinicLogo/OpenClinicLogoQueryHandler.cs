using ClinicHub.Application.Common.Abstractions;
using ClinicHub.Application.Common.Messaging;
using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Attachments.Contract;
using Microsoft.EntityFrameworkCore;

namespace ClinicHub.Application.Features.Foundation.Looks.Queries.OpenClinicLogo;

internal sealed class OpenClinicLogoQueryHandler(IAppDbContext db, IAttachmentService attachments)
    : IQueryHandler<OpenClinicLogoQuery, AttachmentContent>
{
    public async Task<Result<AttachmentContent>> Handle(OpenClinicLogoQuery query, CancellationToken cancellationToken)
    {
        // The current clinic's row only, through the clinic filter
        var clinicId = await db.ClinicLooks.Where(l => l.LogoId == query.Id)
            .Select(l => (int?)l.ClinicId).FirstOrDefaultAsync(cancellationToken);
        return clinicId is { } id
            ? await attachments.OpenAsync(ClinicLogo.OwnerOf(id), query.Id, cancellationToken)
            : FoundationErrors.LogoNotFound;
    }
}
