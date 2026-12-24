using System.Data.Common;
using System.Text.Json;
using ClinicHub.Application.Common.Abstractions;
using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Foundation.Contract;
using ClinicHub.Application.Features.Platform.Contract;
using ClinicHub.Domain.Foundation;
using Microsoft.EntityFrameworkCore;

namespace ClinicHub.Application.Features.Foundation.Temporary;

/// <summary>The answer until the mechanism exists; replacing it is one registration.</summary>
internal sealed class TemporaryVersions(ICurrentClinic clinic, IAppDbContext db, ICurrentUser currentUser, TimeProvider clock) : IVersions
{
    /// <summary>SQLSTATE of a unique index's refusal.</summary>
    private const string UniqueViolation = "23505";

    public async Task<Result<Draft>> SaveDraftAsync(VersionedThing thing, string content, SeenVersion seen, CancellationToken cancellationToken = default)
    {
        if (!await clinic.IsTrialAsync(cancellationToken))
            return FoundationErrors.NotReleased;
        var draft = await FindDraftAsync(thing, cancellationToken);
        if (draft?.At != seen.DraftChangedAt)
            return FoundationErrors.ChangedByOther;
        var saved = draft is null
            ? await AddDraftAsync(thing, content, seen.PublishedNumber, cancellationToken)
            : await ChangeDraftAsync(draft, content, cancellationToken);
        return saved is null ? FoundationErrors.ChangedByOther : saved;
    }

    public async Task<Result<Draft>> GetDraftAsync(VersionedThing thing, CancellationToken cancellationToken = default)
    {
        if (!await clinic.IsTrialAsync(cancellationToken))
            return FoundationErrors.NotReleased;
        var draft = await FindDraftAsync(thing, cancellationToken);
        return draft is null ? null : new Draft(ContentOf(draft), draft.At);
    }

    public async Task<Result<int>> PublishAsync(VersionedThing thing, CancellationToken cancellationToken = default)
    {
        if (!await clinic.IsTrialAsync(cancellationToken))
            return FoundationErrors.NotReleased;
        var draft = await FindDraftAsync(thing, cancellationToken);
        // Someone published it first
        if (draft is null)
            return FoundationErrors.ChangedByOther;
        var number = (await NewestNumberAsync(thing, cancellationToken) ?? 0) + 1;
        // The draft's own row becomes the version. Of two people at once the second waits here, then finds no draft
        var published = await db.FoundationEntries
            .Where(e => e.Id == draft.Id && e.Kind == FoundationEntryKind.Draft)
            .ExecuteUpdateAsync(s => s
                .SetProperty(e => e.Kind, FoundationEntryKind.Version)
                .SetProperty(e => e.Number, number)
                .SetProperty(e => e.StaffId, currentUser.StaffId)
                .SetProperty(e => e.At, Now()), cancellationToken);
        return published == 0 ? FoundationErrors.ChangedByOther : number;
    }

    public async Task<Result<PublishedVersion>> GetPublishedAsync(VersionedThing thing, int? number = null, CancellationToken cancellationToken = default)
    {
        if (!await clinic.IsTrialAsync(cancellationToken))
            return FoundationErrors.NotReleased;
        var version = await VersionsOf(thing).AsNoTracking()
            .Where(e => number == null || e.Number == number)
            .OrderByDescending(e => e.Number)
            .FirstOrDefaultAsync(cancellationToken);
        return version is null ? null : new PublishedVersion(version.Number.Value, ContentOf(version), version.At);
    }

    /// <summary>Null when someone else's draft came first, also when it is published by now.</summary>
    private async Task<Draft> AddDraftAsync(VersionedThing thing, string content, int? seenNumber, CancellationToken cancellationToken)
    {
        // What the caller hasn't saved yet goes first, so that a refusal below is only about the draft
        await db.SaveChangesAsync(cancellationToken);
        var draft = new FoundationEntry
        {
            Kind = FoundationEntryKind.Draft,
            StaffId = currentUser.StaffId,
            At = Now(),
            Subject = SubjectOf(thing),
            Data = DataOf(content),
        };
        db.FoundationEntries.Add(draft);
        try
        {
            await db.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException exception) when (exception.InnerException is DbException { SqlState: UniqueViolation })
        {
            // EF went back to its savepoint: the caller's transaction goes on, without this row
            db.FoundationEntries.Remove(draft);
            return null;
        }
        // Asked only now: with this draft in its place nobody else can start or publish one, so the answer can't grow old
        if (await NewestNumberAsync(thing, cancellationToken) != seenNumber)
        {
            db.FoundationEntries.Remove(draft);
            await db.SaveChangesAsync(cancellationToken);
            return null;
        }
        return new Draft(content, draft.At);
    }

    /// <summary>Null when someone else changed or published it since it was read.</summary>
    private async Task<Draft> ChangeDraftAsync(FoundationEntry draft, string content, CancellationToken cancellationToken)
    {
        // Always later than the one before: it is what tells two changes apart
        var at = Now();
        if (at <= draft.At)
            at = draft.At.AddMicroseconds(1);
        var changed = await db.FoundationEntries
            .Where(e => e.Id == draft.Id && e.Kind == FoundationEntryKind.Draft && e.At == draft.At)
            .ExecuteUpdateAsync(s => s
                .SetProperty(e => e.Data, DataOf(content))
                .SetProperty(e => e.StaffId, currentUser.StaffId)
                .SetProperty(e => e.At, at), cancellationToken);
        return changed == 0 ? null : new Draft(content, at);
    }

    private Task<FoundationEntry> FindDraftAsync(VersionedThing thing, CancellationToken cancellationToken)
    {
        var subject = SubjectOf(thing);
        return db.FoundationEntries.AsNoTracking()
            .FirstOrDefaultAsync(e => e.Kind == FoundationEntryKind.Draft && e.Subject == subject, cancellationToken);
    }

    private IQueryable<FoundationEntry> VersionsOf(VersionedThing thing)
    {
        var subject = SubjectOf(thing);
        return db.FoundationEntries.Where(e => e.Kind == FoundationEntryKind.Version && e.Subject == subject);
    }

    private Task<int?> NewestNumberAsync(VersionedThing thing, CancellationToken cancellationToken) =>
        VersionsOf(thing).MaxAsync(e => e.Number, cancellationToken);

    private static string SubjectOf(VersionedThing thing) => $"{thing.Kind}:{thing.Id}";

    /// <summary>To the microsecond, as the column keeps it: what is answered equals what is read later.</summary>
    private DateTime Now()
    {
        var now = clock.GetUtcNow().UtcDateTime;
        return now.AddTicks(-(now.Ticks % TimeSpan.TicksPerMicrosecond));
    }

    // As text inside the JSON: jsonb would reorder the module's own shape, and a version must read the same later
    private sealed record Kept(string Content);

    private static string DataOf(string content) => JsonSerializer.Serialize(new Kept(content), JsonSerializerOptions.Web);

    private static string ContentOf(FoundationEntry entry) => JsonSerializer.Deserialize<Kept>(entry.Data, JsonSerializerOptions.Web).Content;
}
