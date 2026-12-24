using ClinicHub.Domain.Foundation;

namespace ClinicHub.Application.Features.Foundation.Temporary;

/// <summary>Writes one row of what the temporary answers keep: in the current clinic, by the caller, now.</summary>
internal interface IFoundationEntryWriter
{
    /// <summary>The row, not saved.</summary>
    /// <param name="kind">One of <c>FoundationEntryKind</c>.</param>
    /// <param name="subject">Null when nothing looks it up.</param>
    /// <param name="data">Kept as JSON.</param>
    FoundationEntry New(string kind, string subject, object data);

    /// <summary>
    /// Saved at once, in the caller's transaction when one is open. A row that can't be saved throws.
    /// </summary>
    /// <inheritdoc cref="New" path="/param" />
    Task AddAsync(string kind, string subject, object data, CancellationToken cancellationToken);
}
