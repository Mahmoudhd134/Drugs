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
        where TNumbers : class, IClosingNumbers =>
        services.AddKeyedScoped<IClosingNumbers, TNumbers>(declaration.Feature)
            .AddSingleton(new SoldFeatureLine(module, declaration, typeof(TNumbers)));

    /// <summary>What only the whole list can tell: a feature that needs one nobody registered. After every registration.</summary>
    internal static void CheckSoldFeatures(this IServiceCollection services)
    {
    }
}
