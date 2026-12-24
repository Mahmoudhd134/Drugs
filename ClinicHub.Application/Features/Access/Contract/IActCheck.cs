namespace ClinicHub.Application.Features.Access.Contract;

/// <summary>May the caller do this act in the current clinic?</summary>
public interface IActCheck
{
    Task<ActAnswer> CheckAsync(Act act, CancellationToken cancellationToken = default);
}

/// <param name="Refusal">Set when the answer is <see cref="ActVerdict.No"/>: the first reason in the order of <see cref="ActRefusal"/>.</param>
public sealed record ActAnswer(ActVerdict Verdict, ActRefusal? Refusal = null)
{
    public bool IsYes => Verdict != ActVerdict.No;
}

public enum ActVerdict
{
    Yes,
    /// <summary>Yes, for what is the person's own.</summary>
    YesOwnOnly,
    No,
}

/// <summary>Why not, in the order they are asked.</summary>
public enum ActRefusal
{
    /// <summary>The clinic is suspended (403 <c>clinicSuspended</c>).</summary>
    Clinic,
    /// <summary>The staff member is stopped or gone, or the clinic is deleted (403 <c>noAccess</c>).</summary>
    Account,
    /// <summary>Not released to this clinic yet (403 <c>notReleased</c>).</summary>
    Release,
    /// <summary>The feature is closed (403 <c>featureClosed</c>).</summary>
    Feature,
    /// <summary>Not among the person's permissions (403 <c>forbidden</c>).</summary>
    Permission,
}
