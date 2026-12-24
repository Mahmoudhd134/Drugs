using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Access.Contract;

namespace ClinicHub.Application.Features.Foundation.Contract;

/// <summary>Who sees patients in the clinic, in the order they are shown; nobody: an empty list. For now: every active staff member.</summary>
public interface ISeesPatients
{
    Task<Result<IReadOnlyList<StaffName>>> ListAsync(CancellationToken cancellationToken = default);

    /// <summary>With those who were stopped, marked: for what is older. A new choice never offers them.</summary>
    Task<Result<IReadOnlyList<StaffName>>> ListWithStoppedAsync(CancellationToken cancellationToken = default);
}
