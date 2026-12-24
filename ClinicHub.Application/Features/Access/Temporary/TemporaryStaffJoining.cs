using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Access.Contract;
using ClinicHub.Application.Features.Access.StaffMembers;
using ClinicHub.Application.Features.Access.StaffMembers.Commands.AddStaff;
using ClinicHub.Application.Features.Platform.Contract;
using MediatR;

namespace ClinicHub.Application.Features.Access.Temporary;

/// <summary>
/// The answer until the mechanism exists; replacing it is one registration. The staff page's own command, with its checks: sent while the
/// caller's runs, it joins that transaction.
/// </summary>
internal sealed class TemporaryStaffJoining(ICurrentClinic clinic, ISender sender) : IStaffJoining
{
    public async Task<Result<StaffJoined>> AddAsync(NewStaffMember person, CancellationToken cancellationToken = default)
    {
        if (await clinic.GetAsync(cancellationToken) is not { IsTrial: true })
            return AccessErrors.NotReleased;
        var added = await sender.Send(new AddStaffCommand(person.Phone, person.FullName, person.RoleIds?.ToList()), cancellationToken);
        if (added.IsSuccess)
            return new StaffJoined(StaffJoining.Added, added.Data.Id);
        return added.Error == StaffErrors.StaffExists
            ? new StaffJoined(StaffJoining.AlreadyHere, null)
            : Result<StaffJoined>.Failure(added.Errors);
    }
}
