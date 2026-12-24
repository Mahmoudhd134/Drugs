using ClinicHub.Application.Common.Results;

namespace ClinicHub.Application.Features.Foundation.Contract;

/// <summary>A point where clinics work in different ways; each module declares its own (registered as this interface).</summary>
public interface IWorkingPoint
{
    WorkingPoint Point { get; }
}

/// <param name="Suggested">The key of one of <paramref name="Ways"/>.</param>
public sealed record WorkingPoint(string Key, IReadOnlyList<WayOfWorking> Ways, string Suggested);

/// <param name="Name">What the way is called, for whoever chooses.</param>
/// <param name="Result">What happens in the clinic when it is chosen.</param>
public sealed record WayOfWorking(string Key, Sentence Name, Sentence Result);

/// <summary>How this clinic works at a point. For now: the suggested way.</summary>
public interface IWaysOfWorking
{
    /// <summary>The key of the way. A point nobody declared throws and names it: a mistake of the code, never a guess.</summary>
    Task<Result<string>> GetAsync(string point, DateOnly? on = null, CancellationToken cancellationToken = default);
}
