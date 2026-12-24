using ClinicHub.Application.Common.Access;
using ClinicHub.Application.Common.Messaging;
using ClinicHub.Application.Features.Access.Contract;

namespace ClinicHub.Application.Features.Foundation.Days.Queries.GetClinicDay;

/// <summary>The clinic's day now and the server's time, for a page whose device may have another.</summary>
public record GetClinicDayQuery : IQuery<ClinicDayDto>, IHasAct
{
    public static Act Act { get; } = new() { Who = new ActWho.EveryStaffMember(), Feature = Feature.Base, Part = Part.DayList };
}
