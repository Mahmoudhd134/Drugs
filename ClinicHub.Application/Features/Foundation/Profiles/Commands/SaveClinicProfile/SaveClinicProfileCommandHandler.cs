using ClinicHub.Application.Common.Abstractions;
using ClinicHub.Application.Common.Access;
using ClinicHub.Application.Common.Messaging;
using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Foundation.Contract;
using ClinicHub.Application.Features.Platform.Contract;
using Microsoft.EntityFrameworkCore;
using ProfileRow = ClinicHub.Domain.Foundation.ClinicProfile;

namespace ClinicHub.Application.Features.Foundation.Profiles.Commands.SaveClinicProfile;

internal sealed class SaveClinicProfileCommandHandler(
    IAppDbContext db,
    ICurrentClinic clinic,
    IClinicProfile details,
    ISavedChanges saved,
    IChangeLog changeLog) : ICommandHandler<SaveClinicProfileCommand, ClinicProfileDto>
{
    public async Task<Result<ClinicProfileDto>> Handle(SaveClinicProfileCommand command, CancellationToken cancellationToken)
    {
        var pieces = new List<PieceSeen>();
        Add(ClinicDetails.ShortName, command.ShortName);
        Add(ClinicDetails.Phone, command.Phone);
        Add(ClinicDetails.Address, command.Address);

        // Also what refuses a clinic that isn't a trial one, which the platform team's act doesn't ask
        var state = await saved.SaveAsync(ClinicDetails.Subject, pieces, command.Operation, cancellationToken);
        if (!state.IsSuccess)
            return state.Error;
        if (state.Data == SavedState.Saved)
        {
            var kept = await KeepAsync(command, cancellationToken);
            if (!kept.IsSuccess)
                return kept.Error;
        }
        return await ClinicDetails.ReadPageAsync(clinic, details, saved, cancellationToken);

        void Add(string piece, ProfileChange change)
        {
            if (change is not null)
                pieces.Add(new PieceSeen(piece, change.Seen));
        }
    }

    private async Task<Result> KeepAsync(SaveClinicProfileCommand command, CancellationToken cancellationToken)
    {
        // Changes nothing, but holds the clinic's place until the end: of two people who write the first two details at the same moment, the second then finds
        // the row of the first instead of making another
        await db.ClinicPlaces.Where(p => p.IsFirst).ExecuteUpdateAsync(s => s.SetProperty(p => p.IsFirst, true), cancellationToken);
        var place = await db.ClinicPlaces.SingleAsync(p => p.IsFirst, cancellationToken);
        var profile = await db.ClinicProfiles.SingleOrDefaultAsync(cancellationToken);
        if (profile is null)
            db.ClinicProfiles.Add(profile = new ProfileRow());

        var values = new List<ChangedValue>();
        if (command.ShortName is { } shortName)
            profile.ShortName = Changed("clinicProfile.shortName", profile.ShortName, ProfileText.Of(shortName.Value));
        if (command.Phone is { } typed && ProfileText.TryPhone(typed.Value, out var phone))
            profile.Phone = Changed("clinicProfile.phone", profile.Phone, phone);
        if (command.Address is { } address)
            place.Address = Changed("clinicProfile.address", place.Address, ProfileText.Of(address.Value));
        await db.SaveChangesAsync(cancellationToken);

        // The same values again: saved, and nothing for the history
        return values.Count == 0
            ? Result.Success()
            : await changeLog.AddAsync(new SettingChange(Part.ClinicProfile, ClinicDetails.Subject, new Sentence("clinicProfile.changed"), values), cancellationToken);

        string Changed(string name, string before, string after)
        {
            if (after != before)
                values.Add(new ChangedValue(new Sentence(name), before, after));
            return after;
        }
    }
}
