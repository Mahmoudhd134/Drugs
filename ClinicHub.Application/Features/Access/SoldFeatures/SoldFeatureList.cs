using ClinicHub.Application.Common.Access;
using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Access.Contract;
using ClinicHub.Application.Features.Foundation.Contract;

namespace ClinicHub.Application.Features.Access.SoldFeatures;

/// <inheritdoc />
internal sealed class SoldFeatureList : ISoldFeatures
{
    public IReadOnlyList<FeatureDeclaration> All => throw new NotImplementedException();

    public Task<Result<Sentence>> ClosingAsync(Feature feature, CancellationToken cancellationToken = default) => throw new NotImplementedException();

    public Task<Result<IReadOnlyList<JobSuggestion>>> SuggestAsync(Feature feature, CancellationToken cancellationToken = default) => throw new NotImplementedException();
}
