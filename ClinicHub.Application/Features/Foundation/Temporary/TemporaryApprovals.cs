using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Foundation.Contract;

namespace ClinicHub.Application.Features.Foundation.Temporary;

/// <summary>The answer until the mechanism exists; replacing it is one registration.</summary>
internal sealed class TemporaryApprovals : IApprovals
{
    public Task<Result<ApprovalState>> AskAsync(ApprovalRequest request, CancellationToken cancellationToken = default) =>
        throw new NotImplementedException();

    public Task<Result<ApprovalState>> GetAsync(string subject, CancellationToken cancellationToken = default) =>
        throw new NotImplementedException();
}
