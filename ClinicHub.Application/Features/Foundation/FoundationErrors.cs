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

    /// <summary>Code <c>notFound</c>: the same answer for a logo that is missing, a former one, another clinic's, and in a clinic that has no look.</summary>
    public static readonly Error LogoNotFound =
        new(CommonErrors.NotFound.Code, "The file does not exist.", ErrorType.NotFound);
}
