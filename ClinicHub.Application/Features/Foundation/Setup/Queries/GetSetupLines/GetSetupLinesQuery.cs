using ClinicHub.Application.Common.Access;
using ClinicHub.Application.Common.Messaging;
using ClinicHub.Application.Features.Access.Contract;

namespace ClinicHub.Application.Features.Foundation.Setup.Queries.GetSetupLines;

/// <summary>What the modules say at the lines of the setup page, in the order of the lines, those the caller may see alone.</summary>
/// <param name="Only">One line asked again, by its name; a name that is no line: nothing.</param>
public record GetSetupLinesQuery(string Only = null) : IQuery<IReadOnlyList<SetupLineDto>>, IHasAct
{
    public static Act Act { get; } = new() { Who = new ActWho.EveryStaffMember(), Feature = Feature.Base, Part = Part.Setup };
}
