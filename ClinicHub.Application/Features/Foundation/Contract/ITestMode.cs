namespace ClinicHub.Application.Features.Foundation.Contract;

/// <summary>Which patients a list, a count or a search is about. For now always the ordinary ones.</summary>
public interface ITestMode
{
    PatientsShown Current { get; }
    /// <summary>Is it the clinic's test patient? For now nobody is.</summary>
    Task<bool> IsTestPatientAsync(int patientId, CancellationToken cancellationToken = default);
}

public enum PatientsShown
{
    Ordinary,
    TestPatientOnly,
}
