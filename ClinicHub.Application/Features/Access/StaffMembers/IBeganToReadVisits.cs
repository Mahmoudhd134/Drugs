namespace ClinicHub.Application.Features.Access.StaffMembers;

/// <summary>
/// The one check of "who began to read visits?": every screen that changes a person's permissions, adds them or starts them again passes through it after its save. For now the change is
/// saved and nobody is told.
/// </summary>
internal interface IBeganToReadVisits
{
    /// <param name="staffIds">Whose permissions changed, or who came in with theirs.</param>
    /// <returns>Those who began to read visits by it.</returns>
    Task<IReadOnlyList<int>> CheckAsync(IReadOnlyList<int> staffIds, CancellationToken cancellationToken = default);
}
