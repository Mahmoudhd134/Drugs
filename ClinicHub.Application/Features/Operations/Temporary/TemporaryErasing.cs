using ClinicHub.Application.Features.Attachments.Contract;
using ClinicHub.Application.Features.Operations.Contract;

namespace ClinicHub.Application.Features.Operations.Temporary;

/// <summary>The answer until the mechanism exists; replacing it is one registration.</summary>
internal sealed class TemporaryErasing : IErasing
{
    public Task<EraseAnswer> EraseTestPatientFilesAsync(EraseTestPatientFiles request, CancellationToken cancellationToken = default) =>
        throw new NotImplementedException();
}
