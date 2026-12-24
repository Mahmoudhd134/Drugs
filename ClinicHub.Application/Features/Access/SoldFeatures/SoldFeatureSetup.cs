using ClinicHub.Application.Features.Access.Authorization;
using ClinicHub.Application.Features.Access.Contract;
using Microsoft.Extensions.DependencyInjection;

namespace ClinicHub.Application.Features.Access.SoldFeatures;

/// <summary>One declared feature and who fills its closing sentence.</summary>
internal sealed record SoldFeatureLine(string Module, FeatureDeclaration Declaration, Type Numbers);

/// <summary>How a module declares a feature that is sold (in <c>AddApplication</c>). Every gap throws there, when the application starts.</summary>
public static class SoldFeatureSetup
{
    /// <param name="module">The module's own name, for the message of a gap.</param>
    public static IServiceCollection AddSoldFeature<TNumbers>(this IServiceCollection services, string module, FeatureDeclaration declaration)
        where TNumbers : class, IClosingNumbers
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(module);
        ArgumentNullException.ThrowIfNull(declaration);
        var faults = SoldFeatureRules.FaultsOf(declaration, PermissionCatalog.All);
        if (faults.Count > 0)
            throw new InvalidOperationException($"The module '{module}': {declaration.Feature} {string.Join("; ", faults)}.");
        if (LinesIn(services).FirstOrDefault(line => line.Declaration.Feature == declaration.Feature) is { } other)
            throw new InvalidOperationException($"The module '{module}': {declaration.Feature} is already declared by the module '{other.Module}'.");
        return services.AddKeyedScoped<IClosingNumbers, TNumbers>(declaration.Feature)
            .AddSingleton(new SoldFeatureLine(module, declaration, typeof(TNumbers)));
    }

    /// <summary>What only the whole list can tell: a feature that needs one nobody registered. After every registration.</summary>
    internal static void CheckSoldFeatures(this IServiceCollection services)
    {
        var faults = SoldFeatureRules.FaultsOf(LinesIn(services));
        if (faults.Count > 0)
            throw new InvalidOperationException(string.Join(" ", faults));
    }

    private static List<SoldFeatureLine> LinesIn(IServiceCollection services) =>
        services.Where(s => !s.IsKeyedService).Select(s => s.ImplementationInstance).OfType<SoldFeatureLine>().ToList();
}
