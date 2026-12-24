using ClinicHub.Api.Controllers;
using ClinicHub.Api.Errors;
using ClinicHub.Api.Shared;
using ClinicHub.Application.Features.Foundation.Profiles;
using ClinicHub.Application.Features.Foundation.Profiles.Commands.SaveClinicProfile;
using ClinicHub.Application.Features.Foundation.Profiles.Queries.GetClinicProfile;
using MediatR;
using Microsoft.AspNetCore.Mvc;

namespace ClinicHub.Api.Features.Foundation;

/// <summary>The current clinic's details: its whole staff reads them, whoever may edit them saves.</summary>
[Route("api/v1/clinic-profile")]
[InClinic]
public class ClinicProfileController(ISender sender) : BaseApiController
{
    [HttpGet]
    public async Task<ActionResult<ClinicProfileDto>> Get(CancellationToken cancellationToken) =>
        (await sender.Send(new GetClinicProfileQuery(), cancellationToken)).ToOk();

    [HttpPut]
    public async Task<ActionResult<ClinicProfileDto>> Save(SaveClinicProfileCommand command, CancellationToken cancellationToken) =>
        (await sender.Send(command, cancellationToken)).ToOk();
}
