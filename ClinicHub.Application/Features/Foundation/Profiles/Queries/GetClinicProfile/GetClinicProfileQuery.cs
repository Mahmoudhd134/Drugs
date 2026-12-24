using ClinicHub.Application.Common.Access;
using ClinicHub.Application.Common.Messaging;
using ClinicHub.Application.Features.Access.Contract;

namespace ClinicHub.Application.Features.Foundation.Profiles.Queries.GetClinicProfile;

/// <summary>The current clinic's details, for its whole staff.</summary>
public record GetClinicProfileQuery : IQuery<ClinicProfileDto>, IHasAct
{
    public static Act Act { get; } = new() { Who = new ActWho.EveryStaffMember(), Feature = Feature.Base, Part = Part.ClinicProfile };
}
