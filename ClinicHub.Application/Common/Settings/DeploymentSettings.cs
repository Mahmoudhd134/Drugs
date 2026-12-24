namespace ClinicHub.Application.Common.Settings;

/// <summary>Config section <c>Deployment</c>: what this running copy is. Not to be confused with a trial clinic, a mark of one clinic.</summary>
public class DeploymentSettings
{
    /// <summary>A copy for trying things, with invented data only: the strip on every page, and the infrastructure's temporary answers. Off unless written.</summary>
    public bool IsTrialCopy { get; set; }
    /// <summary>Off in the test hosts, which call the work themselves.</summary>
    public bool RunsBackgroundWork { get; set; } = true;
}
