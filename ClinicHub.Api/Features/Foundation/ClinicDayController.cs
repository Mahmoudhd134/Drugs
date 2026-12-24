using ClinicHub.Api.Controllers;
using ClinicHub.Api.Errors;
using ClinicHub.Api.Shared;
using ClinicHub.Application.Features.Foundation.Days;
using ClinicHub.Application.Features.Foundation.Days.Queries.GetClinicDay;
using MediatR;
using Microsoft.AspNetCore.Mvc;

namespace ClinicHub.Api.Features.Foundation;

/// <summary>The clinic's day and the server's time.</summary>
[Route("api/v1/clinic-day")]
[InClinic]
public class ClinicDayController(ISender sender) : BaseApiController
{
    [HttpGet]
    public async Task<ActionResult<ClinicDayDto>> Get(CancellationToken cancellationToken) =>
        (await sender.Send(new GetClinicDayQuery(), cancellationToken)).ToOk();
}
