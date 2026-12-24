using ClinicHub.Application.Common.Messaging;
using ClinicHub.Application.Common.Results;

namespace ClinicHub.Application.Features.Access.Authorization.Queries.GetPermissions;

internal sealed class GetPermissionsQueryHandler : IQueryHandler<GetPermissionsQuery, IReadOnlyList<PermissionDefinition>>
{
    private static readonly IReadOnlyList<PermissionDefinition> Ordinary =
        PermissionCatalog.All.Where(p => ClinicPermissions.Of(isTrial: false).Contains(p.Key)).ToList();

    public Task<Result<IReadOnlyList<PermissionDefinition>>> Handle(GetPermissionsQuery query,
        CancellationToken cancellationToken) =>
        Task.FromResult(Result<IReadOnlyList<PermissionDefinition>>.Success(Ordinary));
}
