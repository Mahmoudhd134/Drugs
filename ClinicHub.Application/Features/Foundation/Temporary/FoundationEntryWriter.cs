using System.Text.Json;
using System.Text.Json.Serialization;
using ClinicHub.Application.Common.Abstractions;
using ClinicHub.Domain.Foundation;

namespace ClinicHub.Application.Features.Foundation.Temporary;

/// <inheritdoc />
internal sealed class FoundationEntryWriter(IAppDbContext db, ICurrentUser currentUser, TimeProvider clock) : IFoundationEntryWriter
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter(JsonNamingPolicy.CamelCase) },
    };

    public async Task AddAsync(string kind, string subject, object data, CancellationToken cancellationToken)
    {
        db.FoundationEntries.Add(new FoundationEntry
        {
            Kind = kind,
            StaffId = currentUser.StaffId,
            At = clock.GetUtcNow().UtcDateTime,
            Subject = subject,
            Data = JsonSerializer.Serialize(data, JsonOptions),
        });
        await db.SaveChangesAsync(cancellationToken);
    }
}
