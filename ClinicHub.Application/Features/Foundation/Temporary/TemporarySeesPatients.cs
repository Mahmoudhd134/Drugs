using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Access.Contract;
using ClinicHub.Application.Features.Foundation.Contract;

namespace ClinicHub.Application.Features.Foundation.Temporary;

/// <summary>The answer until the mechanism exists; replacing it is one registration.</summary>
internal sealed class TemporarySeesPatients : ISeesPatients
{
    public Task<Result<IReadOnlyList<StaffName>>> ListAsync(CancellationToken cancellationToken = default) =>
        throw new NotImplementedException();
}
