using ClinicHub.Application.Common.Messaging;

namespace ClinicHub.Application.Features.Access.Authorization.Queries.GetPermissions;

/// <summary>The permissions of an ordinary clinic, in catalog order (labels are translated in the SPA).</summary>
public record GetPermissionsQuery : IQuery<IReadOnlyList<PermissionDefinition>>;
