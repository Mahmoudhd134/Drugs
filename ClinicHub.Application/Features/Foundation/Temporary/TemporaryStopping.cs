using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Foundation.Contract;
using ClinicHub.Application.Features.Platform.Contract;

namespace ClinicHub.Application.Features.Foundation.Temporary;

/// <summary>The answer until the mechanism exists; replacing it is one registration.</summary>
internal sealed class TemporaryStopping(ICurrentClinic clinic, IPlaceReader places) : IStopping
{
    public async Task<Result<StopAnswer>> AskAsync(Subject thing, CancellationToken cancellationToken = default)
    {
        FoundationGuard.TextOf(thing);
        if (!await clinic.IsTrialAsync(cancellationToken))
            return FoundationErrors.NotReleased;
        var usedIn = (await places.ReadByModuleAsync<IUsedIn, Subject, Use>(thing, cancellationToken: cancellationToken))
            .Where(module => module.Failed || module.Answers.Count > 0).ToList();
        // A module that couldn't say may be the one that blocks
        var mayStop = !usedIn.Any(module => module.Failed || module.Answers.Any(use => use.Blocks));
        return new StopAnswer(mayStop, MayDelete: false, usedIn);
    }
}
