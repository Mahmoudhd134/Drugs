using ClinicHub.Application.Features.Access.Contract;

namespace ClinicHub.Application.Features.Access.Authorization;

/// <summary>
/// The other side of <see cref="IRunningAct"/>, for the two behaviors: what each running command or query must keep to. One entry each, the
/// innermost on top, since a handler may send another.
/// </summary>
public interface IRunningActs
{
    /// <summary>Around the whole request, once it is allowed. Dispose ends it.</summary>
    /// <param name="act">Null when it declares none.</param>
    /// <param name="isLimited">Allowed for the person's own only.</param>
    IDisposable Begin(string request, Act act, bool isLimited);

    /// <summary>Its handler starts, for the first time or again after a transient failure: what an earlier try did is rolled back and doesn't count.</summary>
    void HandlerStarts();

    /// <summary>
    /// Its handler ended well and nothing is committed yet. Throws when it was limited and never asked for its limit, or opens
    /// patient data and no access line was saved, by it or by what it sent and ended well.
    /// </summary>
    void HandlerSucceeded();
}
