using ClinicHub.Application.Common.Abstractions;
using ClinicHub.Domain.Foundation;

namespace ClinicHub.Application.Features.Foundation.Temporary;

/// <inheritdoc />
internal sealed class FoundationEntryWriter(IAppDbContext db, ICurrentUser currentUser, TimeProvider clock) : IFoundationEntryWriter
{
    public FoundationEntry New(string kind, string subject, object data) => new()
    {
        Kind = kind,
        StaffId = currentUser.StaffId,
        At = clock.GetUtcNow().UtcDateTime,
        Subject = subject,
        Data = KeptJson.Write(data),
    };

    public async Task AddAsync(string kind, string subject, object data, CancellationToken cancellationToken)
    {
        db.FoundationEntries.Add(New(kind, subject, data));
        await db.SaveChangesAsync(cancellationToken);
    }
}
