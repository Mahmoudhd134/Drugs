using ClinicHub.Application.Common.Access;
using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Foundation.Contract;

namespace ClinicHub.Application.Features.Access.Contract;

/// <summary>
/// What a module says of a feature that is sold, registered with <c>services.AddSoldFeature&lt;TNumbers&gt;("access", declaration)</c>. The application
/// doesn't start when something is missing; the message names the module and what is missing.
/// </summary>
/// <param name="Is">What the clinic gets, in a sentence.</param>
/// <param name="Without">How the clinic manages without it.</param>
/// <param name="Needs">The features it needs; empty = none.</param>
/// <param name="SuggestedFor">The keys suggested for each ready job when the feature is opened. A job that isn't there is suggested nothing.</param>
/// <param name="Stops">What stops when it is closed.</param>
/// <param name="Stays">What stays.</param>
/// <param name="Closing">The sentence with the clinic's own numbers, before it is closed: <see cref="IClosingNumbers"/> fills it.</param>
public sealed record FeatureDeclaration(Feature Feature, Sentence Is, Sentence Without, IReadOnlyList<Feature> Needs,
    IReadOnlyDictionary<ReadyJob, IReadOnlyList<string>> SuggestedFor, Sentence Stops, Sentence Stays, Sentence Closing);

/// <summary>The numbers of the current clinic for <see cref="FeatureDeclaration.Closing"/>. One that fails stops the closing.</summary>
public interface IClosingNumbers
{
    Task<IReadOnlyDictionary<string, object>> ReadAsync(CancellationToken cancellationToken = default);
}

public interface ISoldFeatures
{
    /// <summary>In the order of <see cref="Feature"/>.</summary>
    IReadOnlyList<FeatureDeclaration> All { get; }

    /// <summary>What closing it would do in the current clinic, with its numbers. A feature nobody declared throws.</summary>
    Task<Result<Sentence>> ClosingAsync(Feature feature, CancellationToken cancellationToken = default);

    /// <summary>
    /// What is suggested for each job of the current clinic when the feature is opened, by what the job is like and never by its name. It gives nothing to anyone.
    /// </summary>
    Task<Result<IReadOnlyList<JobSuggestion>>> SuggestAsync(Feature feature, CancellationToken cancellationToken = default);
}

/// <param name="Like">Null = like no ready job.</param>
/// <param name="Keys">Empty = nothing is suggested.</param>
public sealed record JobSuggestion(int RoleId, string Name, ReadyJob? Like, IReadOnlyList<string> Keys);
