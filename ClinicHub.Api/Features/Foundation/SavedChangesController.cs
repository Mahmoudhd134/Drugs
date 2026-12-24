using ClinicHub.Api.Controllers;
using ClinicHub.Api.Errors;
using ClinicHub.Api.Shared;
using ClinicHub.Application.Features.Foundation.Saving;
using ClinicHub.Application.Features.Foundation.Saving.Queries.GetSavedChange;
using MediatR;
using Microsoft.AspNetCore.Mvc;

namespace ClinicHub.Api.Features.Foundation;

/// <summary>Was a press saved? For a page that got no answer.</summary>
[Route("api/v1/saved-changes")]
[InClinic]
public class SavedChangesController(ISender sender) : BaseApiController
{
    [HttpGet("{operation:guid}")]
    public async Task<ActionResult<SavedChangeDto>> Get(Guid operation, CancellationToken cancellationToken) =>
        (await sender.Send(new GetSavedChangeQuery(operation), cancellationToken)).ToOk();
}
