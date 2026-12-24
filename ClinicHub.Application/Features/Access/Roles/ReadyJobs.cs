using ClinicHub.Application.Features.Access.Contract;
using ClinicHub.Domain.Access;

namespace ClinicHub.Application.Features.Access.Roles;

/// <summary>A ready job as a role keeps it (<see cref="Role.Like"/>), and the ready role (<see cref="DefaultRoles"/>) that is made as it.</summary>
internal static class ReadyJobs
{
    private static readonly IReadOnlyList<(ReadyJob Job, string Like, string ReadyRole)> All =
    [
        (ReadyJob.Owner, RoleLikeness.Owner, DefaultRoles.Owner),
        (ReadyJob.Manager, RoleLikeness.Manager, DefaultRoles.Manager),
        (ReadyJob.Doctor, RoleLikeness.Doctor, DefaultRoles.Doctor),
        (ReadyJob.Secretary, RoleLikeness.Secretary, DefaultRoles.Secretary),
        (ReadyJob.Assistant, RoleLikeness.Assistant, DefaultRoles.Assistant),
    ];

    /// <summary>Null when the role is like none.</summary>
    public static ReadyJob? JobOf(string like) => All.Where(j => j.Like == like).Select(j => (ReadyJob?)j.Job).FirstOrDefault();

    /// <summary>
    /// What a ready role is like when it is made: each its own job in a trial clinic, the Owner alone in an ordinary one. Never asked of a role
    /// that is there: its name may be anyone's by then.
    /// </summary>
    public static string LikeOfNew(string readyRole, bool isTrial) =>
        isTrial || readyRole == DefaultRoles.Owner ? All.Single(j => j.ReadyRole == readyRole).Like : null;
}
