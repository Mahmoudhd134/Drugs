using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Common.Validation;
using ClinicHub.Application.Features.Access.Authorization;
using ClinicHub.Domain.Common;
using FluentValidation;

namespace ClinicHub.Application.Features.Access.Roles.Commands.UpdateRole;

/// <summary>Like <c>CreateRoleCommandValidator</c>: name, then permissions (a missing list is <c>invalidRequest</c>).</summary>
internal sealed class UpdateRoleCommandValidator : AbstractValidator<UpdateRoleCommand>
{
    public UpdateRoleCommandValidator(IClinicPermissionList permissions)
    {
        RuleFor(x => x.Name).ValidName(FieldLimits.RoleNameMaxLength);
        RuleFor(x => x.Permissions).NotNull().WithError(CommonErrors.InvalidRequest);
        // One error for the whole list (not one per key), so a huge list of bad keys gives a small answer. Against the clinic's
        // own list: a registered permission it doesn't have is refused like one nobody knows
        RuleFor(x => x.Permissions)
            .MustAsync(async (keys, token) => keys.All((await permissions.GetAsync(token)).Contains)).When(x => x.Permissions is not null)
            .WithError(RoleErrors.UnknownPermission);
    }
}
