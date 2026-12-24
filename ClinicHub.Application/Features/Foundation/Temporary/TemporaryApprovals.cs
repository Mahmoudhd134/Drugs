using System.Text.Json;
using ClinicHub.Application.Common.Abstractions;
using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Foundation.Contract;
using ClinicHub.Application.Features.Platform.Contract;
using ClinicHub.Domain.Foundation;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace ClinicHub.Application.Features.Foundation.Temporary;

/// <summary>The answer until the mechanism exists; replacing it is one registration.</summary>
internal sealed class TemporaryApprovals(
    ICurrentClinic clinic,
    IClinicScope clinicScope,
    IAppDbContext db,
    IFoundationEntryWriter entries,
    IFoundationRows rows,
    ITransactionRunner transaction,
    IAfterCommit afterCommit,
    IPublisher publisher,
    ICurrentUser currentUser,
    TimeProvider clock) : IApprovals
{
    public async Task<Result<Approval>> AskAsync(ApprovalRequest request, CancellationToken cancellationToken = default)
    {
        var subject = FoundationGuard.TextOf(request.Subject);
        FoundationGuard.CheckPeople(request.Permission, request.StaffIds);
        if (!await clinic.IsTrialAsync(cancellationToken))
            return FoundationErrors.NotReleased;

        var asked = entries.New(FoundationEntryKind.Approval, subject, request);
        asked.State = FoundationApprovalState.Waiting;
        // In one transaction: the one that waits is never withdrawn without the new one in its place
        return await transaction.RunAsync<Result<Approval>>(async token =>
        {
            // Again only when someone else asked, answered or withdrew between two of these statements
            while (true)
            {
                if (await rows.AddApprovalAsync(asked, token) is { } id)
                    return await FindAsync(id, token);
                var waiting = await Approvals.Where(e => e.Subject == subject && e.State == FoundationApprovalState.Waiting)
                    .Select(e => new { e.Id, IsTheSame = e.Data == asked.Data }).SingleOrDefaultAsync(token);
                if (waiting is null)
                    continue;
                if (waiting.IsTheSame)
                    return await FindAsync(waiting.Id, token);
                await WithdrawAsync(waiting.Id, request.Subject, token);
            }
        }, _ => true, cancellationToken);
    }

    public async Task<Result<Approval>> GetAsync(long id, CancellationToken cancellationToken = default)
    {
        if (!await clinic.IsTrialAsync(cancellationToken))
            return FoundationErrors.NotReleased;
        return await FindAsync(id, cancellationToken);
    }

    public async Task<Result<Approval>> GetLastAsync(Subject subject, CancellationToken cancellationToken = default)
    {
        var text = FoundationGuard.TextOf(subject);
        if (!await clinic.IsTrialAsync(cancellationToken))
            return FoundationErrors.NotReleased;
        return Whole(await Approvals.Where(e => e.Subject == text).OrderByDescending(e => e.Id).FirstOrDefaultAsync(cancellationToken));
    }

    public async Task<Result<Approval>> WithdrawAsync(long id, CancellationToken cancellationToken = default)
    {
        if (!await clinic.IsTrialAsync(cancellationToken))
            return FoundationErrors.NotReleased;
        if (await FindAsync(id, cancellationToken) is not { } approval)
            return (Approval)null;
        await WithdrawAsync(id, approval.Request.Subject, cancellationToken);
        return await FindAsync(id, cancellationToken);
    }

    /// <summary>One statement, and only while it waits: an answer that came first stays.</summary>
    private async Task WithdrawAsync(long id, Subject subject, CancellationToken cancellationToken)
    {
        var state = NameOf(ApprovalState.Withdrawn);
        var now = clock.GetUtcNow().UtcDateTime;
        var withdrawn = await Approvals.Where(e => e.Id == id && e.State == FoundationApprovalState.Waiting)
            .ExecuteUpdateAsync(s => s
                .SetProperty(e => e.State, state)
                .SetProperty(e => e.EndedBy, currentUser.StaffId)
                .SetProperty(e => e.EndedAt, now), cancellationToken);
        if (withdrawn == 0)
            return;
        var clinicId = (await clinic.GetAsync(cancellationToken)).Id;
        await afterCommit.AddAsync(async token =>
        {
            // The commit may come after the block that had set the clinic
            using var inClinic = clinicScope.Use(clinicId);
            await publisher.Publish(new ApprovalEnded(id, subject), token);
        });
    }

    private IQueryable<FoundationEntry> Approvals =>
        db.FoundationEntries.AsNoTracking().Where(e => e.Kind == FoundationEntryKind.Approval);

    private async Task<Approval> FindAsync(long id, CancellationToken cancellationToken) =>
        Whole(await Approvals.FirstOrDefaultAsync(e => e.Id == id, cancellationToken));

    private static Approval Whole(FoundationEntry entry) => entry is null ? null
        : new Approval(entry.Id, Enum.Parse<ApprovalState>(entry.State, ignoreCase: true), KeptJson.Read<ApprovalRequest>(entry.Data),
            entry.StaffId, entry.At, entry.EndedBy, entry.EndedAt);

    private static string NameOf(ApprovalState state) => JsonNamingPolicy.CamelCase.ConvertName(state.ToString());
}
