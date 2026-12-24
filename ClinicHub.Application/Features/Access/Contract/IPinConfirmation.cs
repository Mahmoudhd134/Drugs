using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Foundation.Contract;

namespace ClinicHub.Application.Features.Access.Contract;

/// <summary>
/// An act its person confirms with their PIN. The window (SPA, <c>ConfirmWithPin</c>) gives a proof, the command carries it, and its handler asks here
/// before it changes anything. For now there is no PIN: the window has the sentence and two buttons, and its proof is good in a trial clinic only.
/// </summary>
public interface IPinConfirmation
{
    /// <param name="proof">What the window gave.</param>
    /// <param name="sentence">What they confirmed, the same one the window showed.</param>
    /// <returns><c>pinNotConfirmed</c> when the proof is missing or isn't good.</returns>
    Task<Result> CheckAsync(string proof, Sentence sentence, CancellationToken cancellationToken = default);
}
