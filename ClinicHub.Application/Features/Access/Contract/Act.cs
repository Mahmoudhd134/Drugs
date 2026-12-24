using ClinicHub.Application.Common.Access;
using ClinicHub.Application.Features.Access.Authorization;

namespace ClinicHub.Application.Features.Access.Contract;

/// <summary>
/// What a command or a query does, declared on it (<see cref="IHasAct"/>): who may, in which feature, and what happens to it
/// when a sold feature is closed. Checked before the handler, wherever it is sent from. A unit test refuses a declaration
/// that lacks something and names it.
/// </summary>
public sealed record Act
{
    /// <summary>Who may do it.</summary>
    public ActWho Who { get; init; }
    public Feature? Feature { get; init; }
    /// <summary>Which piece of the screens it belongs to: what is released to a clinic, or not yet.</summary>
    public Part? Part { get; init; }
    /// <summary>What it is once the feature is closed. Needed in a sold feature (<see cref="FeatureExtensions.IsSold"/>).</summary>
    public ActKind? WhenClosed { get; init; }
    /// <summary>Set: the act may be limited to what is the person's own.</summary>
    public OwnOnly Own { get; init; }
    /// <summary>
    /// Its answer holds anything of a patient, a name in a list too; a number of patients alone doesn't count. One that succeeds without an access
    /// line (<c>IAccessLog</c>, Foundation) fails (<see cref="IRunningAct"/>), also when it found nobody.
    /// </summary>
    public bool OpensPatientData { get; init; }
    /// <summary>Timed and background work may do it too, with nobody signed in (<c>ISystemCaller</c>). Not said: it may not.</summary>
    public bool SystemToo { get; init; }
    /// <summary>The platform team may do it too, in any clinic and whatever its features. Not said: it may not.</summary>
    public bool PlatformToo { get; init; }

    /// <summary>What makes it an act that nobody may ever do, as the end of a sentence about it; null = it is whole.</summary>
    public string Fault() => ActFaults.Of(this);
}

/// <summary>
/// Limited to the person's own (their visits, their share), until they hold <paramref name="LiftedBy"/>. The handler asks
/// <see cref="IRunningAct.LimitedTo"/>.
/// </summary>
public sealed record OwnOnly(string LiftedBy);

public enum ActKind
{
    /// <summary>Starts something new: stops with the feature.</summary>
    New,
    /// <summary>Reads what was there: goes on.</summary>
    ReadOld,
    /// <summary>Finishes what had begun: goes on.</summary>
    FinishBegun,
}

/// <summary>Who may do an act: one of the records below.</summary>
public abstract record ActWho
{
    /// <summary>Whoever holds the permission.</summary>
    public sealed record Holds(string Permission) : ActWho;
    /// <summary>Whoever holds at least one of them.</summary>
    public sealed record HoldsAny(params IReadOnlyList<string> Permissions) : ActWho;
    /// <summary>Every active staff member, whatever the role.</summary>
    public sealed record EveryStaffMember : ActWho;
    /// <summary>The owner as the owner, also when the feature was never opened. Nobody gets it by a permission.</summary>
    public sealed record OwnerAsOwner : ActWho;
    /// <summary>Nobody but the application itself, in its timed and background work.</summary>
    public sealed record TheSystem : ActWho;
    /// <summary>Whoever opens the link they were sent. Never opens patient data.</summary>
    public sealed record LinkHolder : ActWho;
    /// <summary>The platform team, from this level up.</summary>
    public sealed record PlatformTeam(PlatformLevel From) : ActWho;
}

public enum PlatformLevel
{
    Operator,
    Administrator,
}
