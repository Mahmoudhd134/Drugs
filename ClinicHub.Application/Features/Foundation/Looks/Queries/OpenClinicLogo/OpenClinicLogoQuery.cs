using ClinicHub.Application.Common.Access;
using ClinicHub.Application.Common.Messaging;
using ClinicHub.Application.Features.Access.Contract;
using ClinicHub.Application.Features.Attachments.Contract;

namespace ClinicHub.Application.Features.Foundation.Looks.Queries.OpenClinicLogo;

/// <summary>The current clinic's logo; the controller answers it through <c>ToFile()</c>. Any id but the one its look names: 404.</summary>
public record OpenClinicLogoQuery(Guid Id) : IQuery<AttachmentContent>, IHasAct
{
    public static Act Act { get; } = new() { Who = new ActWho.EveryStaffMember(), Feature = Feature.Base, Part = Part.ClinicLook };
}
