using System.Reflection;
using ClinicHub.Application.Features.Operations.SelfCheck;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ClinicHub.Api.Features.Operations;

/// <summary>
/// <c>GET /api/v1/self-check</c>, without a login: 200 when everything works, 503 when a part stopped or the last check is
/// too old. The last result only: asking never starts a check.
/// </summary>
[ApiController, AllowAnonymous, Route("api/v1/self-check")]
public class SelfCheckController(ISelfCheck selfCheck) : ControllerBase
{
    private static readonly string Version =
        typeof(SelfCheckController).Assembly.GetCustomAttribute<AssemblyInformationalVersionAttribute>()?.InformationalVersion;

    [HttpGet, ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
    public ActionResult<SelfCheckDto> Get()
    {
        var last = selfCheck.Last;
        var answer = new SelfCheckDto(last.Works, last.Stopped.Select(part => part.ToString().ToLowerInvariant()).ToList(), Version, last.CheckedAt);
        return StatusCode(last.Works ? StatusCodes.Status200OK : StatusCodes.Status503ServiceUnavailable, answer);
    }
}

/// <param name="Stopped"><c>data</c>, <c>files</c>; empty with <paramref name="Works"/> false = no fresh result.</param>
/// <param name="Version">The build's version, with its commit.</param>
/// <param name="CheckedAt">UTC; null before the first check ended.</param>
public sealed record SelfCheckDto(bool Works, IReadOnlyList<string> Stopped, string Version, DateTime? CheckedAt);
