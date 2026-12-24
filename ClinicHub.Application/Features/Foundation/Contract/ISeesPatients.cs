using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Access.Contract;

namespace ClinicHub.Application.Features.Foundation.Contract;

/// <summary>Who sees patients in the clinic. For now: every active staff member.</summary>
public interface ISeesPatients
{
    Task<Result<IReadOnlyList<StaffName>>> ListAsync(CancellationToken cancellationToken = default);
}
