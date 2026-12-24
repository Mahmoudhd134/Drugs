using ClinicHub.Application.Common.Access;
using ClinicHub.Application.Features.Access.Authorization;
using ClinicHub.Application.Features.Access.Contract;
using ClinicHub.Application.Features.Foundation.Contract;

namespace ClinicHub.Application.Features.Access.SoldFeatures;

/// <summary>What a declaration must say, and what it suggests. Pure.</summary>
internal static class SoldFeatureRules
{
    /// <summary>Every fault of one declaration, as the end of a sentence about it; empty = it is whole.</summary>
    /// <param name="permissions">The registered permissions.</param>
    public static IReadOnlyList<string> FaultsOf(FeatureDeclaration declaration, IReadOnlyList<PermissionDefinition> permissions) =>
    [
        .. IsSold(declaration.Feature) ? Array.Empty<string>() : ["is no feature that is sold"],
        .. Missing(declaration.Is, "lacks its sentence (Is)"),
        .. Missing(declaration.Without, "lacks how the clinic manages without it (Without)"),
        .. FaultsOfNeeds(declaration),
        .. FaultsOfSuggestion(declaration, permissions),
        .. Missing(declaration.Stops, "lacks what stops when it is closed (Stops)"),
        .. Missing(declaration.Stays, "lacks what stays when it is closed (Stays)"),
        .. Missing(declaration.Closing, "lacks its closing sentence (Closing)"),
    ];

    /// <summary>What only the whole list can tell: each feature that needs one nobody declared, as a sentence that names the module.</summary>
    public static IReadOnlyList<string> FaultsOf(IReadOnlyList<SoldFeatureLine> lines) =>
        lines.SelectMany(line => line.Declaration.Needs
                .Where(needed => lines.All(other => other.Declaration.Feature != needed))
                .Select(needed => $"The module '{line.Module}': {line.Declaration.Feature} needs {needed}, which nobody registered."))
            .ToList();

    /// <summary>The keys suggested for a job that is like this one; none when it is like no ready job.</summary>
    public static IReadOnlyList<string> SuggestedFor(FeatureDeclaration declaration, ReadyJob? like) =>
        like is { } job && declaration.SuggestedFor.TryGetValue(job, out var keys) ? keys : [];

    private static bool IsSold(Feature feature) => Enum.IsDefined(feature) && feature.IsSold();

    private static IEnumerable<string> Missing(Sentence sentence, string fault) =>
        string.IsNullOrWhiteSpace(sentence?.Key) ? [fault] : [];

    private static IEnumerable<string> FaultsOfNeeds(FeatureDeclaration declaration)
    {
        if (declaration.Needs is null)
            return ["lacks the features it needs, or that it needs none (Needs)"];
        return declaration.Needs.Where(needed => needed == declaration.Feature || !IsSold(needed))
            .Select(needed => needed == declaration.Feature ? "needs itself" : $"needs {needed}, which is no feature that is sold");
    }

    private static IEnumerable<string> FaultsOfSuggestion(FeatureDeclaration declaration, IReadOnlyList<PermissionDefinition> permissions)
    {
        // Nothing for any job is an answer only of a feature that has no permission to suggest
        if (declaration.SuggestedFor is null || declaration.SuggestedFor.Values.All(keys => keys is { Count: 0 }) && permissions.Any(p => p.Feature == declaration.Feature))
        {
            yield return "lacks its suggestion for each job (SuggestedFor)";
            yield break;
        }
        foreach (var (job, keys) in declaration.SuggestedFor)
        {
            if (!Enum.IsDefined(job))
                yield return $"suggests for {job}, which is no ready job";
            if (keys is null)
                yield return $"lacks what it suggests for {job}";
            foreach (var key in keys ?? [])
                if (permissions.FirstOrDefault(p => p.Key == key) is not { } permission)
                    yield return $"suggests '{key}' for {job}, which nobody registered";
                else if (permission.Feature != declaration.Feature)
                    yield return $"suggests '{key}' for {job}, which is of {permission.Feature}";
        }
    }
}
