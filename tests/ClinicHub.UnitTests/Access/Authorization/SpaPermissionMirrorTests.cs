using ClinicHub.Application.Features.Access.Authorization;
using ClinicHub.Application.Features.Access.Roles;
using ClinicHub.UnitTests.TestSupport;
using Shouldly;

namespace ClinicHub.UnitTests.Access.Authorization;

/// <summary>
/// The SPA's copy of the permission catalog against the backend's own (access tech § Frontend: <c>permissions.ts</c>
/// "mirrors the backend <c>Permissions</c> class; keep in sync"; access business § القواعد: every permission has its
/// label). The Vitest twins compare with a hand-written TypeScript list; only this side reads the real catalog, so a
/// key added to <c>Permissions</c> and forgotten in the SPA fails here.
/// </summary>
[Trait("Area", "access")]
public class SpaPermissionMirrorTests
{
    [Fact]
    [Trait("Case", "ACC-008")]
    public void Permissions_ts_holds_exactly_the_backend_keys()
    {
        var spaKeys = SpaSources.PermissionKeys();

        spaKeys.ShouldBeUnique();
        spaKeys.ShouldBe(PermissionCatalog.Keys, ignoreOrder: true, $"the SPA's permissions vs the Permissions class ({SpaSources.ReaderHint})");
        spaKeys.Count.ShouldBe(43);
    }

    [Fact]
    [Trait("Case", "ACT-073")]
    public void The_words_of_the_web_app_and_what_a_key_needs_are_those_of_the_server()
    {
        SpaSources.PermissionWords().ShouldBe(PermissionWords.All.Select(w => $"{w.Name} {char.ToLowerInvariant($"{w.Group}"[0])}{$"{w.Group}"[1..]}: {string.Join(", ", w.Keys)}"));
        SpaSources.PermissionNeeds().ShouldBe(PermissionCatalog.All.Where(p => p.Requires.Count > 0).Select(p => $"{p.Key}: {string.Join(", ", p.Requires)}"), ignoreOrder: true);
    }

    [Theory]
    [Trait("Case", "ACC-009")]
    [InlineData("en")]
    [InlineData("ar")]
    public void Every_backend_permission_resource_and_module_has_its_label(string language)
    {
        var texts = SpaSources.LocaleKeys(language);

        foreach (var permission in PermissionCatalog.All)
        {
            var where = $"{language} ({SpaSources.ReaderHint})";
            texts.ShouldContain($"permissions.{permission.Key}", where);
            texts.ShouldContain($"permissionResources.{permission.Resource}", where);
            texts.ShouldContain($"permissionModules.{permission.Module}", where);
        }
    }

    [Fact]
    public void The_locale_reader_finds_the_same_keys_in_both_languages()
    {
        // The reader itself: both languages have the same keys (they are typed alike) and the known ones are found
        var en = SpaSources.LocaleKeys("en");
        var ar = SpaSources.LocaleKeys("ar");

        en.Count.ShouldBeGreaterThan(300);
        ar.ShouldBe(en, ignoreOrder: true);
        en.ShouldContain("app.name");
        en.ShouldContain("errors.notFound");
        en.ShouldContain("permissions.drugs.list");
        en.ShouldContain("permissions.prescriptions.create");
        en.ShouldNotContain("permissions.drugs");
    }
}
