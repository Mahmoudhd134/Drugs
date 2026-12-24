using ClinicHub.Application.Common.Abstractions;
using ClinicHub.Application.Common.Access;
using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Access.Contract;
using ClinicHub.Application.Features.Access.Roles;
using ClinicHub.Application.Features.Foundation.Contract;
using ClinicHub.Application.Features.Platform.Contract;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace ClinicHub.Application.Features.Access.SoldFeatures;

/// <summary>The questions about one clinic are answered in a trial clinic, and are <c>notReleased</c> everywhere else.</summary>
internal sealed class SoldFeatureList(IEnumerable<SoldFeatureLine> lines, IServiceProvider services, ICurrentClinic clinic, IAppDbContext db)
    : ISoldFeatures
{
    public IReadOnlyList<FeatureDeclaration> All { get; } = lines.Select(line => line.Declaration).OrderBy(declaration => declaration.Feature).ToList();

    public async Task<Result<Sentence>> ClosingAsync(Feature feature, CancellationToken cancellationToken = default)
    {
        var declaration = DeclarationOf(feature);
        if (!await IsTrialAsync(cancellationToken))
            return AccessErrors.NotReleased;
        // Numbers that fail go up: nobody closes a feature by a sentence without them
        var numbers = await services.GetRequiredKeyedService<IClosingNumbers>(feature).ReadAsync(cancellationToken)
                      ?? throw new InvalidOperationException($"The numbers of {feature} answered null.");
        return declaration.Closing with { Values = numbers };
    }

    public async Task<Result<IReadOnlyList<JobSuggestion>>> SuggestAsync(Feature feature, CancellationToken cancellationToken = default)
    {
        var declaration = DeclarationOf(feature);
        if (!await IsTrialAsync(cancellationToken))
            return AccessErrors.NotReleased;
        var jobs = await db.Roles.AsNoTracking()
            .OrderByDescending(r => r.IsOwner).ThenBy(r => r.Name).ThenBy(r => r.Id)
            .Select(r => new { r.Id, r.Name, r.Like })
            .ToListAsync(cancellationToken);
        return jobs.Select(job =>
        {
            var like = ReadyJobs.JobOf(job.Like);
            return new JobSuggestion(job.Id, job.Name, like, SoldFeatureRules.SuggestedFor(declaration, like));
        }).ToList();
    }

    private FeatureDeclaration DeclarationOf(Feature feature) =>
        All.FirstOrDefault(declaration => declaration.Feature == feature)
        ?? throw new InvalidOperationException($"No module declares the feature {feature} ({nameof(SoldFeatureSetup.AddSoldFeature)}).");

    private async Task<bool> IsTrialAsync(CancellationToken cancellationToken) => await clinic.GetAsync(cancellationToken) is { IsTrial: true };
}
