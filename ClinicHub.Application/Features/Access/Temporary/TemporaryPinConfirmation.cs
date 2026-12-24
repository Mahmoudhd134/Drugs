using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Access.Contract;
using ClinicHub.Application.Features.Foundation.Contract;

namespace ClinicHub.Application.Features.Access.Temporary;

/// <summary>The answer until the mechanism exists; replacing it is one registration.</summary>
internal sealed class TemporaryPinConfirmation : IPinConfirmation
{
    /// <summary>The proof the window gives until there is a PIN (SPA: <c>features/staffing/contract</c>).</summary>
    public const string Proof = "temporary";

    public Task<Result> CheckAsync(string proof, Sentence sentence, CancellationToken cancellationToken = default) => throw new NotImplementedException();
}
