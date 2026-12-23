using ClinicHub.Application.Common.Abstractions;
using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Foundation.Contract;
using ClinicHub.Application.Features.Platform.Contract;
using ClinicHub.Domain.Foundation;
using Microsoft.EntityFrameworkCore;

namespace ClinicHub.Application.Features.Foundation.Temporary;

/// <summary>The answer until the mechanism exists; replacing it is one registration.</summary>
internal sealed class TemporaryApprovals(ICurrentClinic clinic, IAppDbContext db, IFoundationEntryWriter entries) : IApprovals
{
    public async Task<Result<ApprovalState>> AskAsync(ApprovalRequest request, CancellationToken cancellationToken = default)
    {
        if (!await clinic.IsTrialAsync(cancellationToken))
            return FoundationErrors.NotReleased;
        await entries.AddAsync(FoundationEntryKind.Approval, request.Subject, request, cancellationToken);
        return ApprovalState.Waiting;
    }

    public async Task<Result<ApprovalState>> GetAsync(string subject, CancellationToken cancellationToken = default)
    {
        if (!await clinic.IsTrialAsync(cancellationToken))
            return FoundationErrors.NotReleased;
        var asked = await db.FoundationEntries
            .AnyAsync(e => e.Kind == FoundationEntryKind.Approval && e.Subject == subject, cancellationToken);
        return asked ? ApprovalState.Waiting : CommonErrors.NotFound;
    }
}
