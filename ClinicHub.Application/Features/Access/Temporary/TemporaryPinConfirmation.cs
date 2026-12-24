using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Access.Contract;
using ClinicHub.Application.Features.Foundation.Contract;
using ClinicHub.Application.Features.Platform.Contract;

namespace ClinicHub.Application.Features.Access.Temporary;

/// <summary>The answer until the mechanism exists; replacing it is one registration.</summary>
internal sealed class TemporaryPinConfirmation(ICurrentClinic clinic) : IPinConfirmation
{
    /// <summary>The proof the window gives until there is a PIN (SPA: <c>features/staffing/contract/temporaryProof.ts</c>).</summary>
    public const string Proof = "temporary";

    public async Task<Result> CheckAsync(string proof, Sentence sentence, CancellationToken cancellationToken = default) =>
        proof == Proof && await clinic.GetAsync(cancellationToken) is { IsTrial: true } ? Result.Success() : AccessErrors.PinNotConfirmed;
}
