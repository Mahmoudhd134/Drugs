namespace ClinicHub.Application.Common.Abstractions;

/// <summary>
/// Whether the application itself is the caller: its timed and background work, with nobody signed in (scoped). The trust stands on
/// one rule, written here only: <see cref="Enter"/> is called by whoever starts such work, in the scope made for it (<c>BackgroundWorkService</c>, <c>TimedWorkRound</c>),
/// and by nothing that serves a request. No token, header, route or body is read for it, so nothing a client sends can become the system.
/// What the system may do is what an act allows it (<c>Act.SystemToo</c>, <c>ActWho.TheSystem</c>); it holds no permission.
/// </summary>
public interface ISystemCaller
{
    bool IsSystem { get; }

    /// <summary>From now on, for the rest of this scope. Throws when someone is signed in.</summary>
    void Enter();
}
