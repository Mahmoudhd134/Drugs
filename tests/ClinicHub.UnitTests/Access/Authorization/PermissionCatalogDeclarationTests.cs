using ClinicHub.Application.Common.Access;
using ClinicHub.Application.Features.Access.Authorization;
using Shouldly;

namespace ClinicHub.UnitTests.Access.Authorization;

/// <summary>
/// ACC-007 (access tech § Backend): the catalog is built from the declarations and a bad one throws, so the app refuses
/// to start (the message names the bad key or class). Each container below is a small stand-in for
/// <see cref="Permissions"/>.
/// </summary>
[Trait("Area", "access")]
public class PermissionCatalogDeclarationTests
{
    [Fact]
    public void A_good_declaration_builds_in_order_with_modules_and_requirements()
    {
        var catalog = PermissionCatalog.Build(typeof(Good));

        catalog.Select(p => (p.Key, p.Module, p.Resource, p.Action)).ShouldBe(
        [
            ("drugs.list", "catalog", "drugs", "list"),
            ("drugs.update", "catalog", "drugs", "update"),
            ("prescriptions.create", "prescription", "prescriptions", "create"),
        ]);
        catalog[1].Requires.ShouldBe(["drugs.list"]);
    }

    [Fact]
    [Trait("Case", "ACC-092")]
    public void The_resources_follow_the_given_order()
    {
        PermissionCatalog.Build(typeof(Good), [typeof(Good.Prescriptions), typeof(Good.Drugs)]).Select(p => p.Key)
            .ShouldBe(["prescriptions.create", "drugs.list", "drugs.update"]);
    }

    [Fact]
    [Trait("Case", "ACC-007")]
    [Trait("Case", "ACC-093")]
    public void A_resource_class_left_out_of_the_order_or_listed_twice_throws()
    {
        Should.Throw<InvalidOperationException>(() => PermissionCatalog.Build(typeof(Good), [typeof(Good.Drugs)]))
            .Message.ShouldContain("Prescriptions");
        Should.Throw<InvalidOperationException>(() =>
                PermissionCatalog.Build(typeof(Good), [typeof(Good.Drugs), typeof(Good.Prescriptions), typeof(Good.Drugs)]))
            .Message.ShouldContain("Drugs");
    }

    [Fact]
    [Trait("Case", "ACC-007")]
    public void A_key_that_is_not_resource_dot_action_throws()
    {
        Should.Throw<InvalidOperationException>(() => PermissionCatalog.Build(typeof(NoDot)))
            .Message.ShouldContain("'drugs'");
        Should.Throw<InvalidOperationException>(() => PermissionCatalog.Build(typeof(TwoDots)))
            .Message.ShouldContain("'drugs.list.all'");
        Should.Throw<InvalidOperationException>(() => PermissionCatalog.Build(typeof(UpperCase)))
            .Message.ShouldContain("'drugs.List'");
    }

    [Fact]
    [Trait("Case", "ACC-007")]
    public void A_duplicate_key_throws()
    {
        Should.Throw<InvalidOperationException>(() => PermissionCatalog.Build(typeof(Duplicate)))
            .Message.ShouldContain("'drugs.list'");
    }

    [Fact]
    [Trait("Case", "ACC-007")]
    public void An_unknown_requirement_or_one_on_itself_throws()
    {
        Should.Throw<InvalidOperationException>(() => PermissionCatalog.Build(typeof(UnknownRequirement)))
            .Message.ShouldContain("'drugs.nope'");
        Should.Throw<InvalidOperationException>(() => PermissionCatalog.Build(typeof(RequiresItself)))
            .Message.ShouldContain("'drugs.list'");
    }

    [Fact]
    [Trait("Case", "ACT-076")]
    public void A_permission_that_needs_one_nobody_registered_is_refused_naming_its_module_and_what_is_missing()
    {
        var message = Should.Throw<InvalidOperationException>(() => PermissionCatalog.Build(typeof(NeedsToFly))).Message;

        foreach (var named in new[] { "exampleModule", "packages.sell", "'flies'" }) message.ShouldContain(named, Case.Sensitive);
    }

    [Fact]
    [Trait("Case", "ACT-077")]
    public void A_permission_that_does_not_say_whether_it_reads_medical_content_is_refused_naming_it_and_its_module()
    {
        var message = Should.Throw<InvalidOperationException>(() => PermissionCatalog.Complete(PermissionCatalog.Build(typeof(SilentAboutMedicalContent)))).Message;
        foreach (var named in new[] { "exampleModule", "'packages.sell'", "medical content" }) message.ShouldContain(named, Case.Sensitive);
        message.ShouldNotContain("packages.list");

        PermissionCatalog.Complete(PermissionCatalog.Build(typeof(SaysYesAndNo))).Select(p => p.ReadsMedicalContent).ShouldBe([false, true]);
    }

    [Fact]
    [Trait("Case", "ACC-007")]
    public void A_resource_class_without_a_module_throws()
    {
        Should.Throw<InvalidOperationException>(() => PermissionCatalog.Build(typeof(NoModule)))
            .Message.ShouldContain("Drugs");
        Should.Throw<InvalidOperationException>(() => PermissionCatalog.Build(typeof(BlankModule)))
            .Message.ShouldContain("Drugs");
    }

    [Fact]
    [Trait("Case", "ACC-007")]
    public void A_key_whose_prefix_is_not_its_class_throws()
    {
        Should.Throw<InvalidOperationException>(() => PermissionCatalog.Build(typeof(WrongClass)))
            .Message.ShouldContain("'groups.list'");
    }

    public static class Good
    {
        [PermissionModule("catalog")]
        public static class Drugs
        {
            public const string List = "drugs.list";
            [Requires(List)] public const string Update = "drugs.update";
            // Not a permission: only public string constants count
            public static readonly string NotAConstant = "drugs.ignored";
        }

        [PermissionModule("prescription")]
        public static class Prescriptions
        {
            public const string Create = "prescriptions.create";
        }
    }

    public static class NoDot
    {
        [PermissionModule("catalog")]
        public static class Drugs
        {
            public const string List = "drugs";
        }
    }

    public static class TwoDots
    {
        [PermissionModule("catalog")]
        public static class Drugs
        {
            public const string List = "drugs.list.all";
        }
    }

    public static class UpperCase
    {
        [PermissionModule("catalog")]
        public static class Drugs
        {
            public const string List = "drugs.List";
        }
    }

    public static class Duplicate
    {
        [PermissionModule("catalog")]
        public static class Drugs
        {
            public const string List = "drugs.list";
            public const string Again = "drugs.list";
        }
    }

    public static class UnknownRequirement
    {
        [PermissionModule("catalog")]
        public static class Drugs
        {
            public const string List = "drugs.list";
            [Requires("drugs.nope")] public const string Update = "drugs.update";
        }
    }

    public static class NeedsToFly
    {
        [PermissionModule("exampleModule"), PartOf(Feature.SessionPackages)]
        public static class Packages
        {
            [MedicalContent(false)] public const string List = "packages.list";
            [MedicalContent(false), Requires(List, "flies")] public const string Sell = "packages.sell";
        }
    }

    public static class SilentAboutMedicalContent
    {
        [PermissionModule("exampleModule"), PartOf(Feature.SessionPackages)]
        public static class Packages
        {
            [MedicalContent(false)] public const string List = "packages.list";
            public const string Sell = "packages.sell";
        }
    }

    public static class SaysYesAndNo
    {
        [PermissionModule("exampleModule"), PartOf(Feature.SessionPackages)]
        public static class Packages
        {
            [MedicalContent(false)] public const string List = "packages.list";
            [MedicalContent(true)] public const string Notes = "packages.notes";
        }
    }

    public static class RequiresItself
    {
        [PermissionModule("catalog")]
        public static class Drugs
        {
            [Requires("drugs.list")] public const string List = "drugs.list";
        }
    }

    public static class NoModule
    {
        public static class Drugs
        {
            public const string List = "drugs.list";
        }
    }

    public static class BlankModule
    {
        [PermissionModule(" ")]
        public static class Drugs
        {
            public const string List = "drugs.list";
        }
    }

    public static class WrongClass
    {
        [PermissionModule("catalog")]
        public static class Drugs
        {
            public const string List = "groups.list";
        }
    }
}
