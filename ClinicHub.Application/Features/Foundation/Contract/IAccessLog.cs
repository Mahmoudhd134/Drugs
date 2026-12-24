using ClinicHub.Application.Common.Results;

namespace ClinicHub.Application.Features.Foundation.Contract;

/// <summary>
/// Who opened a patient's data. What it is about isn't opened when this can't be saved. An act that
/// opens patient data and succeeds without a line fails (<c>IRunningAct</c>, Access): whatever implements this tells it of each line it saved.
/// So it writes one also when it finds nobody, without a patient.
/// </summary>
public interface IAccessLog
{
    Task<Result> AddAsync(PatientAccess access, CancellationToken cancellationToken = default);
}

/// <param name="PatientId">Null = no single patient: a list, also an empty one, or the whole clinic (the data download).</param>
/// <param name="Part">What of the patient's data.</param>
public sealed record PatientAccess(int? PatientId, PatientPart Part, PatientAccessKind Kind);

/// <summary>
/// A part of a patient's data (their file, a visit's notes), as the access log names it. Made only from a value written in the code, so nothing
/// about the patient fits in: the module declares its parts as an enum of its own, named after the module:
/// <c>PatientPart.Of(VisitPart.Notes)</c>.
/// </summary>
public sealed record PatientPart
{
    private PatientPart(string name) => Name = name;

    /// <summary>The enum's name and the value's (<c>VisitPart.Notes</c>). It stays in the rows: neither is renamed later.</summary>
    public string Name { get; }

    public static PatientPart Of<TPart>(TPart part) where TPart : struct, Enum =>
        Enum.IsDefined(part)
            ? new PatientPart($"{typeof(TPart).Name}.{part}")
            : throw new ArgumentException($"{part} is no value of {typeof(TPart).Name}.", nameof(part));
}

public enum PatientAccessKind
{
    Opened,
    Changed,
    Printed,
    Downloaded,
}
