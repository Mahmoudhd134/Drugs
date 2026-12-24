using ClinicHub.Application.Common.Results;

namespace ClinicHub.Application.Features.Foundation.Contract;

/// <summary>A point where clinics work in different ways; each module declares its own (registered as this interface).</summary>
public interface IWorkingPoint
{
    WorkingPoint Point { get; }
}

public sealed record WorkingPoint(string Key, IReadOnlyList<string> Ways, string Suggested);

/// <summary>How this clinic works at a point. For now: the suggested way.</summary>
public interface IWaysOfWorking
{
    /// <summary>A point nobody declared throws and names it: a mistake of the code, never a guess.</summary>
    Task<Result<string>> GetAsync(string point, DateOnly? on = null, CancellationToken cancellationToken = default);
}
