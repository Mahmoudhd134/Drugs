using ClinicHub.Application.Features.Foundation.Contract;

namespace ClinicHub.Application.Features.Foundation.Temporary;

/// <summary>The answer until the mechanism exists; replacing it is one registration.</summary>
internal sealed class TemporaryTestMode : ITestMode
{
    public PatientsShown Current => PatientsShown.Ordinary;

    public Task<bool> IsTestPatientAsync(int patientId, CancellationToken cancellationToken = default) => Task.FromResult(false);
}
