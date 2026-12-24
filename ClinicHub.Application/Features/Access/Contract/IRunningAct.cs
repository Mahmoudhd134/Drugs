namespace ClinicHub.Application.Features.Access.Contract;

/// <summary>
/// What a handler must respect of the act it runs (<see cref="IHasAct"/>). Two things are checked before the command's transaction
/// commits, and break it when they were forgotten: a limited act read its limit, and an act that opens patient data left an
/// access line. Only for what is sent as a command or a query: whoever asks <see cref="IActCheck"/> itself sees to both itself.
/// </summary>
public interface IRunningAct
{
    /// <summary>
    /// The staff member whose own things this act is limited to; null = no limit. A handler of an act with
    /// <see cref="Act.Own"/> asks it and filters by it. Throws when the command or query that runs declares no act.
    /// </summary>
    int? LimitedTo();

    /// <summary>Said by the access log itself, when it saved a line; taken back when that line is rolled back. A module never calls it.</summary>
    void AccessLineSaved();
}
