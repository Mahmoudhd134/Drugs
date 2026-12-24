using ClinicHub.Application.Features.Foundation.Contract;

namespace ClinicHub.Application.Features.Access.Contract;

/// <summary>
/// What a module adds to a staff member's card, a button or a line:
/// <c>services.AddAnnouncer&lt;IStaffCard, HoursOnCard&gt;("booking", seenBy: act)</c>. In the order of the modules' names.
/// </summary>
public interface IStaffCard : IAnnouncer<StaffCardOf, StaffCardItem>, IByModule, ISeenBySome;

public sealed record StaffCardOf(int StaffId);

/// <param name="Name">The button's or the line's words. Without them it throws, so its module alone counts as failed there.</param>
/// <param name="Opens">The page it opens, below the clinic's address.</param>
/// <param name="State">What it says now, when there is something to say.</param>
public sealed record StaffCardItem(Sentence Name, string Opens, Sentence State = null)
{
    public Sentence Name { get; } = !string.IsNullOrWhiteSpace(Name?.Key) ? Name
        : throw new ArgumentException($"A staff card's item that opens '{Opens}' has no name.", nameof(Name));
}
