using ClinicHub.Application.Common.Access;
using ClinicHub.Application.Common.Messaging;
using ClinicHub.Application.Features.Access.Contract;

namespace ClinicHub.Application.Features.Foundation.Saving.Queries.GetSavedChange;

/// <summary>"Was it saved?", for a page that got no answer. An operation of another clinic was not.</summary>
public record GetSavedChangeQuery(Guid Operation) : IQuery<SavedChangeDto>, IHasAct
{
    public static Act Act { get; } = new() { Who = new ActWho.EveryStaffMember(), Feature = Feature.Base, Part = Part.Setup };
}
