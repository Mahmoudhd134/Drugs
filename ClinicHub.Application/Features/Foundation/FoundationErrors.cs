using ClinicHub.Application.Common.Results;

namespace ClinicHub.Application.Features.Foundation;

public static class FoundationErrors
{
    /// <summary>Asked in a clinic that doesn't have it yet.</summary>
    public static readonly Error NotReleased =
        new("notReleased", "This part is not released to the clinic yet.", ErrorType.Forbidden);

    /// <summary>Someone else saved the same thing since this person opened it.</summary>
    public static readonly Error ChangedByOther =
        new("changedByOther", "Someone else changed this in the meantime.", ErrorType.Conflict);
}
