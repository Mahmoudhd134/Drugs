using ClinicHub.Domain.Common;

namespace ClinicHub.Domain.Foundation;

/// <summary>
/// One row for each thing the foundation keeps before its own mechanism exists: a line of the change history, an access
/// line, an item that waits for someone, an approval request, a draft, a published version. Only what every kind needs is a
/// column; the rest is JSON.
/// </summary>
public class FoundationEntry : IClinicOwned
{
    public long Id { get; set; }
    public int ClinicId { get; set; }
    /// <summary>One of <see cref="FoundationEntryKind"/>.</summary>
    public string Kind { get; set; }
    /// <summary>The staff member; null for the system and for the platform team.</summary>
    public int? StaffId { get; set; }
    public DateTime At { get; set; }
    /// <summary>What it is about; null when nothing looks it up.</summary>
    public string Subject { get; set; }
    /// <summary>A published version's number; null for every other kind.</summary>
    public int? Number { get; set; }
    /// <summary>An approval's: one of <see cref="FoundationApprovalState"/>; null for every other kind.</summary>
    public string State { get; set; }
    /// <summary>Who ended it, of a settled item and an approval that waits no more; null for the system too.</summary>
    public int? EndedBy { get; set; }
    /// <summary>When it ended; null while it waits, and for the kinds that don't wait.</summary>
    public DateTime? EndedAt { get; set; }
    public string Data { get; set; }
}

public static class FoundationEntryKind
{
    public const string Change = "change";
    public const string Access = "access";
    public const string Waiting = "waiting";
    /// <summary>It waited, and someone dealt with it.</summary>
    public const string Settled = "settled";
    public const string Approval = "approval";
    public const string Draft = "draft";
    public const string Version = "version";
}

public static class FoundationApprovalState
{
    /// <summary>The one state a unique index names; the others are the contract's, in camel case.</summary>
    public const string Waiting = "waiting";
}
