using ClinicHub.Application.Common.Access;
using ClinicHub.Application.Common.Messaging;
using ClinicHub.Application.Features.Access.Contract;

namespace ClinicHub.Application.Features.Foundation.Profiles.Commands.SaveClinicProfile;

/// <summary>
/// Saves the details that changed, from now on. The same operation again changes nothing and gets the same answer. <c>changedByOther</c> when
/// someone else saved one of them since this person read it: then none is saved.
/// </summary>
/// <param name="Operation">The id of the press; an empty one is refused.</param>
/// <param name="ShortName">Null = not changed. So for the phone and the address.</param>
public record SaveClinicProfileCommand(Guid Operation, ProfileChange ShortName, ProfileChange Phone, ProfileChange Address)
    : ICommand<ClinicProfileDto>, IHasAct
{
    public static Act Act { get; } = new()
    {
        Who = new ActWho.Holds(Permissions.Clinic.Details), Feature = Feature.Base, Part = Part.ClinicProfile, PlatformToo = true,
    };
}

/// <param name="Value">As typed; null, empty or only spaces clears it.</param>
/// <param name="Seen">The number the person had open (<see cref="ProfileNumbers"/>).</param>
public sealed record ProfileChange(string Value, int Seen);
