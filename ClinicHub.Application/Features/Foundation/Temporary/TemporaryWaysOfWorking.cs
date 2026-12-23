using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Foundation.Contract;

namespace ClinicHub.Application.Features.Foundation.Temporary;

/// <summary>The answer until the mechanism exists; replacing it is one registration.</summary>
internal sealed class TemporaryWaysOfWorking : IWaysOfWorking
{
    public Task<Result<string>> GetAsync(string point, DateOnly? on = null, CancellationToken cancellationToken = default) =>
        throw new NotImplementedException();
}
