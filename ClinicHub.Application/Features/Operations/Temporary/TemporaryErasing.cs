using ClinicHub.Application.Common.Abstractions;
using ClinicHub.Application.Common.Settings;
using ClinicHub.Application.Features.Attachments.Contract;
using ClinicHub.Application.Features.Foundation.Contract;
using ClinicHub.Application.Features.Operations.Contract;
using ClinicHub.Application.Features.Operations.Requests;

namespace ClinicHub.Application.Features.Operations.Temporary;

/// <summary>The answer until the mechanism exists; replacing it is one registration.</summary>
/// <remarks>The same key twice needs no row: hiding hidden files changes nothing.</remarks>
internal sealed class TemporaryErasing(
    IAttachmentService attachments,
    ITestMode testMode,
    ITransactionRunner transaction,
    DeploymentSettings deployment) : IErasing
{
    public async Task<EraseAnswer> EraseTestPatientFilesAsync(EraseTestPatientFiles request, CancellationToken cancellationToken = default)
    {
        RequestKeyGuard.Check(request.Key);
        if (!deployment.IsTrialCopy)
            return new EraseAnswer(EraseState.Failed, FailureKind.NotAvailable);
        if (!await testMode.IsTestPatientAsync(request.PatientId, cancellationToken))
            return new EraseAnswer(EraseState.Refused);

        // All the records or none
        return await transaction.RunAsync(async token =>
        {
            foreach (var record in request.Records)
                await attachments.DeleteAllAsync(record, token);
            return new EraseAnswer(EraseState.Erased);
        }, _ => true, cancellationToken);
    }
}
