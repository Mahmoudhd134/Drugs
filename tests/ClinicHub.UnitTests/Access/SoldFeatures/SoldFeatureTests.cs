using System.Text.RegularExpressions;
using ClinicHub.Application;
using ClinicHub.Application.Common.Access;
using ClinicHub.Application.Features.Access.Authorization;
using ClinicHub.Application.Features.Access.Contract;
using ClinicHub.Application.Features.Access.Roles;
using ClinicHub.Application.Features.Access.SoldFeatures;
using ClinicHub.Application.Features.Foundation.Contract;
using ClinicHub.UnitTests.Architecture;
using ClinicHub.UnitTests.TestSupport;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Shouldly;

namespace ClinicHub.UnitTests.Access.SoldFeatures;

/// <summary>What a module says of a feature that is sold (<see cref="FeatureDeclaration"/>), and "staff and permissions", the first one declared.</summary>
[Trait("Area", "access")]
public class SoldFeatureTests
{
    private const string Module = "exampleModule";
    private static readonly string[] StaffKeys = ["staff.add", "staff.changeJob", "staff.editJobs"];

    private static Task<IReadOnlyList<FeatureDeclaration>> DeclaredAsync() =>
        new ClinicInMemory().AskAsync<ISoldFeatures, IReadOnlyList<FeatureDeclaration>>(sold => Task.FromResult(sold.All));

    // ---- Staff and permissions ----

    [Fact]
    [Trait("Case", "ACT-074")]
    public async Task Staff_and_permissions_has_its_three_keys_a_word_each_suggested_for_the_owner_and_the_manager_alone()
    {
        PermissionCatalog.All.Where(p => p.Feature == Feature.StaffAndPermissions).Select(p => p.Key).ShouldBe(StaffKeys);

        var words = PermissionWords.All.Where(w => w.Keys.Any(StaffKeys.Contains)).ToList();
        words.Select(w => string.Join(", ", w.Keys)).ShouldBe(StaffKeys, "one word for each key");
        words.ShouldAllBe(w => w.SuggestedFor.Order().SequenceEqual(new[] { "Manager", "Owner" }));
        // Suggested, never given: the manager starts without them
        DefaultRoles.TrialTemplates.Single(r => r.Name == "Manager").Permissions.ShouldNotContain(key => StaffKeys.Contains(key));

        var suggested = (await DeclaredAsync()).Single(d => d.Feature == Feature.StaffAndPermissions).SuggestedFor.Where(s => s.Value.Count > 0).ToDictionary();
        suggested.Keys.ShouldBe([ReadyJob.Owner, ReadyJob.Manager], ignoreOrder: true);
        foreach (var keys in suggested.Values) keys.ShouldBe(StaffKeys, ignoreOrder: true);
    }

    [Fact]
    [Trait("Case", "ACT-079")]
    public void Every_registered_key_of_a_sold_feature_is_whole_and_the_staff_ones_show_staff_and_read_nothing_medical()
    {
        var sold = PermissionCatalog.All.Where(p => p.Feature is { } feature && feature.IsSold()).ToList();
        ActDeclarations.OfKeys(sold).ShouldBeEmpty();

        var staff = sold.Where(p => p.Resource == "staff").ToList();
        staff.Select(p => p.Key).ShouldBe(StaffKeys);
        staff.ShouldAllBe(p => p.Reveals == Revealed.Staff && p.ReadsMedicalContent == false);
    }

    [Fact]
    [Trait("Case", "ACT-079")]
    public async Task Each_feature_with_a_key_is_declared_with_its_own_keys_and_with_texts_in_both_languages()
    {
        var declared = await DeclaredAsync();

        declared.Select(d => d.Feature).ShouldBeUnique();
        PermissionCatalog.All.Select(p => p.Feature.Value).Where(f => f.IsSold()).Distinct().ShouldBeSubsetOf(declared.Select(d => d.Feature));
        var (en, ar) = (SpaSources.LocaleKeys("en"), SpaSources.LocaleKeys("ar"));
        foreach (var one in declared)
        {
            one.SuggestedFor.Values.SelectMany(keys => keys).ShouldBeSubsetOf(PermissionCatalog.All.Where(p => p.Feature == one.Feature).Select(p => p.Key));
            foreach (var sentence in new[] { one.Is, one.Without, one.Stops, one.Stays, one.Closing })
            {
                en.ShouldContain(sentence.Key, SpaSources.ReaderHint);
                ar.ShouldContain(sentence.Key, SpaSources.ReaderHint);
            }
        }
    }

    // ---- A gap ----

    private sealed class NoNumbers : IClosingNumbers
    {
        public Task<IReadOnlyDictionary<string, object>> ReadAsync(CancellationToken cancellationToken = default) =>
            Task.FromResult<IReadOnlyDictionary<string, object>>(new Dictionary<string, object>());
    }

    private static FeatureDeclaration Whole(Feature feature = Feature.StaffAndPermissions) => new(feature,
        Is: new Sentence("example.is"), Without: new Sentence("example.without"), Needs: [],
        SuggestedFor: new Dictionary<ReadyJob, IReadOnlyList<string>> { [ReadyJob.Owner] = feature == Feature.StaffAndPermissions ? StaffKeys : [] },
        Stops: new Sentence("example.stops"), Stays: new Sentence("example.stays"), Closing: new Sentence("example.closing"));

    private static void Register(params FeatureDeclaration[] declarations)
    {
        var services = new ServiceCollection();
        foreach (var declaration in declarations) services.AddSoldFeature<NoNumbers>(Module, declaration);
        services.CheckSoldFeatures();
    }

    private static string Refusal(params FeatureDeclaration[] declarations) => Should.Throw<InvalidOperationException>(() => Register(declarations)).Message;

    private static readonly Dictionary<string, Func<FeatureDeclaration, Sentence, FeatureDeclaration>> SentencesOf = new()
    {
        [nameof(FeatureDeclaration.Is)] = (d, sentence) => d with { Is = sentence },
        [nameof(FeatureDeclaration.Without)] = (d, sentence) => d with { Without = sentence },
        [nameof(FeatureDeclaration.Stops)] = (d, sentence) => d with { Stops = sentence },
        [nameof(FeatureDeclaration.Stays)] = (d, sentence) => d with { Stays = sentence },
        [nameof(FeatureDeclaration.Closing)] = (d, sentence) => d with { Closing = sentence },
    };

    /// <summary>The message names the module and this gap, by its name in the declaration, and none of the others.</summary>
    private static void ShouldName(string message, string gap)
    {
        message.ShouldContain(Module, Case.Sensitive);
        SentencesOf.Keys.Append(nameof(FeatureDeclaration.SuggestedFor)).Where(name => Regex.IsMatch(message, $@"\b{name}\b")).ShouldBe([gap], message);
    }

    [Theory]
    [Trait("Case", "ACT-078")]
    [InlineData(nameof(FeatureDeclaration.Is))]
    [InlineData(nameof(FeatureDeclaration.Without))]
    [InlineData(nameof(FeatureDeclaration.Stops))]
    [InlineData(nameof(FeatureDeclaration.Stays))]
    [InlineData(nameof(FeatureDeclaration.Closing))]
    public void A_sold_feature_without_one_of_its_sentences_is_refused_and_the_module_and_the_gap_are_named(string gap)
    {
        ShouldName(Refusal(SentencesOf[gap](Whole(), null)), gap);
        ShouldName(Refusal(SentencesOf[gap](Whole(), new Sentence(" "))), gap);
    }

    [Fact]
    [Trait("Case", "ACT-078")]
    public void A_sold_feature_without_its_suggestion_per_job_is_refused_and_the_module_and_the_gap_are_named() =>
        ShouldName(Refusal(Whole() with { SuggestedFor = null }), nameof(FeatureDeclaration.SuggestedFor));

    [Fact]
    [Trait("Case", "ACT-078")]
    public void A_sold_feature_that_needs_one_nobody_registered_is_refused_and_both_are_named()
    {
        var needy = Whole() with { Needs = [Feature.OnlineBooking] };

        var message = Refusal(needy);
        message.ShouldContain(Module, Case.Sensitive);
        message.ShouldContain(nameof(Feature.OnlineBooking), Case.Sensitive);
        Should.NotThrow(() => Register(needy, Whole(Feature.OnlineBooking)), "registered after the one that needs it");
    }

    [Fact]
    [Trait("Case", "ACT-078")]
    [Trait("Case", "ACT-079")]
    public void A_whole_one_is_not_refused() => Should.NotThrow(() => Register(Whole()));

    [Fact]
    [Trait("Case", "ACT-078")]
    public void The_application_does_not_start_with_a_feature_that_needs_one_nobody_registered()
    {
        static void Start(params Feature[] needs)
        {
            var services = new ServiceCollection();
            services.AddSoldFeature<NoNumbers>(Module, Whole(Feature.DoctorShares) with { Needs = needs });
            services.AddApplication(new ConfigurationBuilder().Build());
        }

        Should.NotThrow(() => Start(Feature.StaffAndPermissions));
        Should.Throw<InvalidOperationException>(() => Start(Feature.OnlineBooking)).Message.ShouldContain(nameof(Feature.OnlineBooking), Case.Sensitive);
    }
}
