using ClinicHub.Api.Controllers;
using ClinicHub.Api.Errors;
using ClinicHub.Api.Shared;
using ClinicHub.Application.Features.Foundation.Setup;
using ClinicHub.Application.Features.Foundation.Setup.Queries.GetSetupLines;
using MediatR;
using Microsoft.AspNetCore.Mvc;

namespace ClinicHub.Api.Features.Foundation;

/// <summary>What the setup page shows.</summary>
[Route("api/v1/clinic-setup")]
[InClinic]
public class ClinicSetupController(ISender sender) : BaseApiController
{
    /// <param name="only">One line, asked again.</param>
    [HttpGet("lines")]
    public async Task<ActionResult<IReadOnlyList<SetupLineDto>>> Lines([FromQuery] string only, CancellationToken cancellationToken) =>
        (await sender.Send(new GetSetupLinesQuery(only), cancellationToken)).ToOk();
}
