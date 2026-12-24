using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Access.Contract;
using ClinicHub.Application.Features.Foundation.Contract;
using ClinicHub.Application.Features.Platform.Contract;

namespace ClinicHub.Application.Features.Foundation.Temporary;

/// <summary>The answer until the mechanism exists; replacing it is one registration.</summary>
internal sealed class TemporarySeesPatients(ICurrentClinic clinic, IActiveStaff activeStaff) : ISeesPatients
{
    public Task<Result<IReadOnlyList<StaffName>>> ListAsync(CancellationToken cancellationToken = default) =>
        InTrialAsync(activeStaff.ListAsync, cancellationToken);

    public Task<Result<IReadOnlyList<StaffName>>> ListWithStoppedAsync(CancellationToken cancellationToken = default) =>
        InTrialAsync(activeStaff.ListWithStoppedAsync, cancellationToken);

    private async Task<Result<IReadOnlyList<StaffName>>> InTrialAsync(Func<CancellationToken, Task<IReadOnlyList<StaffName>>> read, CancellationToken cancellationToken)
    {
        if (!await clinic.IsTrialAsync(cancellationToken))
            return FoundationErrors.NotReleased;
        return Result<IReadOnlyList<StaffName>>.Success(await read(cancellationToken));
    }
}
