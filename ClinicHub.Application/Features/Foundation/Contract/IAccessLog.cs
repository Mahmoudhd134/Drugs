using ClinicHub.Application.Common.Results;

namespace ClinicHub.Application.Features.Foundation.Contract;

/// <summary>Who opened a patient's data. What it is about isn't opened when this can't be saved.</summary>
public interface IAccessLog
{
    Task<Result> AddAsync(PatientAccess access, CancellationToken cancellationToken = default);
}

/// <param name="PatientId">Null = the whole clinic (the data download).</param>
public sealed record PatientAccess(int? PatientId, string Part, PatientAccessKind Kind);

public enum PatientAccessKind
{
    Opened,
    Changed,
    Printed,
    Downloaded,
}
