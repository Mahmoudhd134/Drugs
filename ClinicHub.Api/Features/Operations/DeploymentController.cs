using ClinicHub.Api.Controllers;
using ClinicHub.Application.Common.Settings;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ClinicHub.Api.Features.Operations;

/// <summary><c>GET /api/v1/deployment</c>: what the browser needs to know before anyone signs in, and nothing else.</summary>
[AllowAnonymous]
public class DeploymentController(DeploymentSettings deployment) : BaseApiController
{
    [HttpGet]
    public ActionResult<DeploymentDto> Get() => new DeploymentDto(deployment.IsTrialCopy);
}

public sealed record DeploymentDto(bool IsTrialCopy);
