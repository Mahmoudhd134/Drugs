using ClinicHub.Api.Controllers;
using ClinicHub.Api.Errors;
using ClinicHub.Api.Shared;
using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Foundation;
using ClinicHub.Application.Features.Foundation.Looks;
using ClinicHub.Application.Features.Foundation.Looks.Queries.OpenClinicLogo;
using MediatR;
using Microsoft.AspNetCore.Mvc;

namespace ClinicHub.Api.Features.Foundation;

/// <summary>The current clinic's look, for its whole staff. The choice itself comes with the context (<c>/me</c>, <c>/auth/*</c>).</summary>
[Route("api/v1/clinic-look")]
[InClinic]
public class ClinicLookController(ISender sender) : BaseApiController
{
    /// <summary>The logo's file, with the headers of <c>ToFile()</c>.</summary>
    [HttpGet("logo/{id:guid}")]
    public async Task<ActionResult> Logo(Guid id, CancellationToken cancellationToken)
    {
        var logo = await sender.Send(new OpenClinicLogoQuery(id), cancellationToken);
        // A clinic without looks has no logo either: the answer of a missing one
        return logo.Error == FoundationErrors.NotReleased ? ((Result)FoundationErrors.LogoNotFound).ToProblem() : logo.ToFile();
    }
}
