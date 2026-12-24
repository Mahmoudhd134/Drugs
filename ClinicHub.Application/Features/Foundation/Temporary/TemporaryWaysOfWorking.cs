using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Foundation.Contract;
using ClinicHub.Application.Features.Platform.Contract;

namespace ClinicHub.Application.Features.Foundation.Temporary;

/// <summary>The answer until the mechanism exists; replacing it is one registration.</summary>
internal sealed class TemporaryWaysOfWorking(ICurrentClinic clinic, IEnumerable<IWorkingPoint> points) : IWaysOfWorking
{
    public async Task<Result<string>> GetAsync(string point, DateOnly? on = null, CancellationToken cancellationToken = default)
    {
        if (!await clinic.IsTrialAsync(cancellationToken))
            return FoundationErrors.NotReleased;
        var declared = points.SingleOrDefault(p => p.Point.Key == point)
            ?? throw new InvalidOperationException($"No module declares the working point '{point}' ({nameof(IWorkingPoint)}).");
        return declared.Point.Suggested;
    }
}
