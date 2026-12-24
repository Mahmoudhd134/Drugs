using ClinicHub.Api.Features.Identity;
using Microsoft.AspNetCore.Authorization;

namespace ClinicHub.Api.Shared;

/// <summary>
/// <c>[InClinic]</c>: a clinic-context token and active access to that clinic (<see cref="AuthPolicies.ClinicContext"/>), for an
/// endpoint that asks no permission. With one: <see cref="HasPermissionAttribute"/>.
/// </summary>
[AttributeUsage(AttributeTargets.Class | AttributeTargets.Method)]
public sealed class InClinicAttribute() : AuthorizeAttribute(AuthPolicies.ClinicContext);
