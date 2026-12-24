using ClinicHub.Application.Features.Attachments.Contract;

namespace ClinicHub.Application.Features.Operations.Contract;

/// <summary>
/// Erase the test patient's files for good. For now, in a trial copy, they are hidden as a delete hides them and the bytes
/// stay; in a real copy it fails and nothing changes.
/// </summary>
public interface IErasing
{
    Task<EraseAnswer> EraseTestPatientFilesAsync(EraseTestPatientFiles request, CancellationToken cancellationToken = default);
}

/// <param name="Records">
/// The asking module's own records that hold the files. That they are this patient's is the module's to check: nothing here can tell.
/// </param>
public sealed record EraseTestPatientFiles(RequestKey Key, int PatientId, IReadOnlyList<AttachmentOwner> Records);

public sealed record EraseAnswer(EraseState State, FailureKind? Failure = null);

public enum EraseState
{
    Erased,
    /// <summary>The patient isn't the clinic's test patient.</summary>
    Refused,
    /// <summary>Nothing changed; ask again.</summary>
    Failed,
}
