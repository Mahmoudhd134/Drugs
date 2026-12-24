namespace ClinicHub.Application.Features.Operations.Contract;

/// <summary>
/// Why something failed. A kind and nothing else: a failure has no place for a patient, a number, a message's text or a code.
/// </summary>
public enum FailureKind
{
    /// <summary>The mechanism isn't built or switched on in this copy.</summary>
    NotAvailable,
    /// <summary>The other side refused it, or a rule of the application did.</summary>
    Refused,
    /// <summary>The other side didn't answer.</summary>
    NoAnswer,
    /// <summary>The application stopped in the middle of it.</summary>
    Interrupted,
    /// <summary>It took longer than its limit and was given up; what it saved is rolled back.</summary>
    TookTooLong,
    /// <summary>A fault of ours; the log has the exception's type.</summary>
    Fault,
}
