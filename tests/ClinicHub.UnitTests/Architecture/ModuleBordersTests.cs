using Shouldly;

namespace ClinicHub.UnitTests.Architecture;

/// <summary>
/// One module uses another only through <c>Features/&lt;Module&gt;/Contract</c> (docs/design/architecture.md § 3.7
/// "Module borders"): the check over the real source, and over small samples of two modules, A (Alpha) and B (Beta).
/// </summary>
[Trait("Area", "infra")]
public class ModuleBordersTests
{
    private static readonly string[] Projects = ["ClinicHub.Domain", "ClinicHub.Application", "ClinicHub.Infrastructure", "ClinicHub.Api"];

    [Fact]
    [Trait("Case", "MOD-001")]
    [Trait("Case", "MOD-003")]
    [Trait("Case", "MOD-013")]
    public void The_modules_use_each_other_through_contracts_or_as_the_list_says()
    {
        var problems = new ModuleBorders(Source()).Against(ModuleCrossings.All);

        // Every problem in full: Shouldly would cut the list
        Assert.True(problems.Count == 0, "Use the other module's Contract; never add to ModuleCrossings, only remove " +
            $"(docs/design/architecture.md § 3.7):\n{string.Join('\n', problems)}");
    }

    [Fact]
    [Trait("Case", "MOD-002")]
    public void A_use_outside_the_contract_and_the_list_is_refused_and_names_both_types()
    {
        var problems = Check("private readonly BetaService _beta;").Against([]);

        problems.ShouldHaveSingleItem().ShouldContain($"{A} -> {Service}");
    }

    [Fact]
    [Trait("Case", "MOD-003")]
    public void An_entry_that_matches_no_use_is_refused_and_named()
    {
        var gone = $"{A} -> Application.Features.Beta.Gone";

        var problems = Check("private readonly BetaService _beta;").Against([$"{A} -> {Service}", gone]);

        problems.ShouldContain(p => p.EndsWith(gone));
        problems.ShouldNotContain(p => p.Contains(Service));
    }

    [Fact]
    [Trait("Case", "MOD-003")]
    public void An_entry_written_twice_is_refused()
    {
        var entry = $"{A} -> {Service}";

        Check("private readonly BetaService _beta;").Against([entry]).ShouldBeEmpty();
        Check("private readonly BetaService _beta;").Against([entry, entry]).ShouldHaveSingleItem().ShouldContain("repeated");
    }

    [Fact]
    [Trait("Case", "MOD-004")]
    public void An_entry_allows_its_two_types_and_no_other_type_of_either_module()
    {
        var borders = new ModuleBorders(Sample("private BetaService _beta; private BetaRules _rules;",
            ("ClinicHub.Application/Features/Alpha/Other.cs", """
                using ClinicHub.Application.Features.Beta;
                namespace ClinicHub.Application.Features.Alpha;
                public class Other { private BetaService _beta; }
                """)));

        borders.Against([$"{A} -> {Service}"]).ShouldBe(
        [
            $"new use of another module: {A} -> Application.Features.Beta.BetaRules",
            $"new use of another module: Application.Features.Alpha.Other -> {Service}",
        ], ignoreOrder: true);
    }

    [Theory]
    [Trait("Case", "MOD-005")]
    [InlineData("object M() { ClinicHub.Application.Features.Beta.BetaService beta = null; return beta; }", "a local variable")]
    [InlineData("void M() { ClinicHub.Application.Features.Beta.BetaService.Run(); }", "a static call")]
    [InlineData("object M() => new ClinicHub.Application.Features.Beta.BetaService();", "new")]
    [InlineData("object M() => new System.Collections.Generic.List<ClinicHub.Application.Features.Beta.BetaService>();", "a generic argument")]
    [InlineData("object M() => typeof(ClinicHub.Application.Features.Beta.BetaService);", "typeof")]
    [InlineData("string M() => nameof(ClinicHub.Application.Features.Beta.BetaService);", "nameof")]
    [InlineData("string M() => ClinicHub.Application.Features.Beta.BetaService.Key;", "a constant, gone from the compiled code")]
    [InlineData("void M() { var beta = ClinicHub.Application.Common.Maker.Make(); }", "a var, its type never written")]
    [InlineData("void M() { ClinicHub.Application.Common.Maker.Take(new()); }", "a new(), its type never written")]
    [InlineData("int M() => ClinicHub.Application.Common.Maker.Make().Count;", "a member of a value handed over")]
    public void A_use_inside_a_method_body_without_a_using_line_is_caught(string member, string how) =>
        Check(member, usings: "").Crossings.ShouldBe([$"{A} -> {Service}"], how);

    [Theory]
    [Trait("Case", "MOD-006")]
    [InlineData("System.Action M() => () => BetaService.Run();", "a lambda")]
    [InlineData("async Task M() { await Task.Yield(); BetaService.Run(); }", "an async method")]
    [InlineData("IEnumerable<int> M() { BetaService.Run(); yield return 1; }", "an iterator")]
    [InlineData("class Inner { class Deeper { void M() => BetaService.Run(); } }", "a nested type")]
    public void A_use_in_nested_code_is_caught_and_named_by_the_outer_type(string member, string how) =>
        Check(member).Crossings.ShouldBe([$"{A} -> {Service}"], how);

    [Theory]
    [Trait("Case", "MOD-007")]
    [InlineData("class AlphaService : BetaService { }", "BetaService", "a base type")]
    [InlineData("class AlphaService : IBeta { }", "IBeta", "an interface")]
    [InlineData("class AlphaService { public BetaService Beta { get; } }", "BetaService", "a property")]
    [InlineData("class AlphaService { void M(BetaService[] beta) { } }", "BetaService", "a parameter")]
    [InlineData("class AlphaService { Task<BetaService> M() => null; }", "BetaService", "a return type")]
    [InlineData("[Beta] class AlphaService { }", "BetaAttribute", "an attribute")]
    [InlineData("class AlphaService { void M<T>() where T : IBeta { } }", "IBeta", "a generic constraint")]
    [InlineData("record AlphaService(BetaService Beta);", "BetaService", "a record's parameter")]
    public void A_use_in_a_signature_is_caught(string type, string used, string how) =>
        new ModuleBorders(Files($"{Using}namespace ClinicHub.Application.Features.Alpha; public {type}".Replace("public [Beta]", "[Beta] public")))
            .Crossings.ShouldBe([$"{A} -> Application.Features.Beta.{used}"], how);

    [Theory]
    [Trait("Case", "MOD-008")]
    [InlineData("int M(ClinicHub.Application.Common.IAppDbContext db) => db.BetaRows.Count();")]
    [InlineData("object M(ClinicHub.Application.Common.IAppDbContext db) => from row in db.BetaRows select 1;")]
    [InlineData("object M(ClinicHub.Application.Common.IAppDbContext db) => db.AlphaRows.Select(a => db.BetaRows.Any());")]
    public void A_table_of_another_module_read_through_the_context_is_caught_with_none_of_its_types_named(string member) =>
        Check(member, usings: "using Microsoft.EntityFrameworkCore;").Crossings.ShouldContain($"{A} -> table BetaRows");

    [Theory]
    [Trait("Case", "MOD-008")]
    [InlineData("ClinicHub.Domain.Beta.BetaRow", "table BetaRows", "a table with a DbSet, by another way")]
    [InlineData("ClinicHub.Domain.Beta.Hidden", "table Hidden", "a table without one")]
    public void A_table_read_by_its_entitys_type_is_a_read_of_the_table(string entity, string table, string how)
    {
        var borders = new ModuleBorders(Sample($"object M(Microsoft.EntityFrameworkCore.DbContext db) => db.Set<{entity}>().ToList();",
            ("ClinicHub.Domain/Beta/Hidden.cs", "namespace ClinicHub.Domain.Beta; public class Hidden { public int Id { get; set; } }")));

        borders.Against([$"{A} -> {entity["ClinicHub.".Length..]}"]).ShouldBe([$"new use of another module: {A} -> {table}"], how);
    }

    [Fact]
    [Trait("Case", "MOD-008")]
    public void An_entry_for_the_entity_does_not_open_its_table()
    {
        var borders = Check("ClinicHub.Domain.Beta.BetaRow M(ClinicHub.Application.Common.IAppDbContext db) => db.BetaRows.First();", usings: "");

        borders.Against([$"{A} -> Domain.Beta.BetaRow"]).ShouldBe([$"new use of another module: {A} -> table BetaRows"]);
    }

    [Fact]
    [Trait("Case", "MOD-008")]
    public void A_navigation_to_another_modules_entity_is_a_read_of_it() =>
        new ModuleBorders(Sample("object M(ClinicHub.Domain.Alpha.Linked row) => row.Betas;",
                ("ClinicHub.Domain/Alpha/Linked.cs", "namespace ClinicHub.Domain.Alpha; public class Linked { public List<Beta.BetaRow> Betas { get; } }")))
            .Crossings.ShouldBe([$"{A} -> Domain.Beta.BetaRow", "Domain.Alpha.Linked -> Domain.Beta.BetaRow"]);

    [Fact]
    [Trait("Case", "MOD-009")]
    public void A_modules_own_tables_pass() =>
        Check("int M(ClinicHub.Application.Common.IAppDbContext db) => db.AlphaRows.Count(a => a.Id > 1);", usings: "").Crossings.ShouldBeEmpty();

    [Fact]
    [Trait("Case", "MOD-010")]
    public void The_other_modules_contract_and_the_shared_places_pass()
    {
        var borders = Check("""
            private ClinicHub.Application.Features.Beta.Contract.IBetaNames _names;
            ClinicHub.Application.Features.Beta.Contract.BetaName M() => _names.Find(ClinicHub.Application.Common.Text.Empty);
            """);

        borders.Crossings.ShouldBeEmpty();
        borders.Problems.ShouldBeEmpty();
    }

    [Theory]
    [Trait("Case", "MOD-011")]
    [InlineData("public interface IBad { ClinicHub.Domain.Beta.BetaRow Find(); }")]
    [InlineData("public record Bad(ClinicHub.Domain.Beta.BetaRow Row);")]
    [InlineData("public interface IBad { System.Linq.IQueryable<int> Rows { get; } }")]
    [InlineData("public interface IBad { Microsoft.EntityFrameworkCore.DbSet<ClinicHub.Domain.Beta.BetaRow> Rows { get; } }")]
    [InlineData("public interface IBad { System.Linq.IOrderedQueryable<int> Rows { get; } }")]
    [InlineData("public interface IBad { Microsoft.EntityFrameworkCore.Query.IIncludableQueryable<string, int> Rows { get; } }")]
    [InlineData("public class Bad { }")]
    public void A_contract_with_an_entity_a_query_or_a_class_is_refused(string code) =>
        new ModuleBorders(Sample("", ("ClinicHub.Application/Features/Beta/Contract/Bad.cs",
                $"namespace ClinicHub.Application.Features.Beta.Contract; {code}")))
            .Problems.ShouldNotBeEmpty();

    [Theory]
    [Trait("Case", "MOD-011")]
    [InlineData("public interface IBad { ClinicHub.Domain.Beta.Dose Usual(); }")]
    [InlineData("public interface IBad { List<ClinicHub.Domain.Beta.Step> Steps(); }")]
    [InlineData("public record Bad(ClinicHub.Domain.Beta.Dose? Usual);")]
    public void A_contract_that_shows_a_stored_type_without_a_table_of_its_own_is_refused(string code) =>
        new ModuleBorders(Sample("",
                ("ClinicHub.Domain/Beta/Stored.cs", """
                    namespace ClinicHub.Domain.Beta;
                    public class Holder { public int Id { get; set; } public Dose Usual { get; set; } }
                    public class Dose { public List<Step> Steps { get; set; } }
                    public class Step { public int Days { get; set; } }
                    public interface IHolders { Microsoft.EntityFrameworkCore.DbSet<Holder> Holders { get; } }
                    """),
                ("ClinicHub.Application/Features/Beta/Contract/Bad.cs", $"namespace ClinicHub.Application.Features.Beta.Contract; {code}")))
            .Problems.ShouldHaveSingleItem().ShouldContain("a contract never shows a stored type");

    [Theory]
    [Trait("Case", "MOD-011")]
    [InlineData("public interface IRows { Microsoft.EntityFrameworkCore.DbSet<{0}> Rows { get; } }", "a DbSet")]
    [InlineData("public class Map : Microsoft.EntityFrameworkCore.IEntityTypeConfiguration<{0}> { public void Configure(Microsoft.EntityFrameworkCore.Metadata.Builders.EntityTypeBuilder<{0}> b) { } }", "a configuration class")]
    [InlineData("public class Map { void M(Microsoft.EntityFrameworkCore.ModelBuilder b) => b.Entity<{0}>(); }", "the model builder")]
    [InlineData("public interface IRows { Microsoft.EntityFrameworkCore.DbSet<Holder> Rows { get; } } public class Holder { public List<{0}> Stored { get; } }", "a stored type that holds it")]
    public void A_stored_type_declared_in_a_contract_is_refused(string stored, string how) =>
        new ModuleBorders(Sample("",
                ("ClinicHub.Application/Features/Beta/Contract/Stored.cs", "namespace ClinicHub.Application.Features.Beta.Contract; public record Stored(int Id);"),
                ("ClinicHub.Domain/Beta/Map.cs", $"namespace ClinicHub.Domain.Beta; {stored.Replace("{0}", "ClinicHub.Application.Features.Beta.Contract.Stored")}")))
            .Problems.ShouldBe(["Application.Features.Beta.Contract.Stored: a contract never holds a stored type"], how);

    [Theory]
    [Trait("Case", "MOD-012")]
    [InlineData("ClinicHub.Domain/Alpha/Crosser.cs")]
    [InlineData("ClinicHub.Infrastructure/Alpha/Crosser.cs")]
    [InlineData("ClinicHub.Infrastructure/Database/Configurations/Alpha/Crosser.cs")]
    [InlineData("ClinicHub.Api/Features/Alpha/Crosser.cs")]
    public void A_use_in_a_modules_part_of_another_project_is_caught(string path) =>
        new ModuleBorders(Sample("", (path, "namespace Elsewhere; public class Crosser { ClinicHub.Domain.Beta.BetaRow Row; }")))
            .Crossings.ShouldBe(["Elsewhere.Crosser -> Domain.Beta.BetaRow"]);

    [Theory]
    [Trait("Case", "MOD-013")]
    [InlineData("ClinicHub.Domain/Gamma/Thing.cs")]
    [InlineData("ClinicHub.Infrastructure/Gamma/Thing.cs")]
    [InlineData("ClinicHub.Infrastructure/Database/Configurations/Gamma/Thing.cs")]
    [InlineData("ClinicHub.Api/Features/Gamma/Thing.cs")]
    [InlineData("ClinicHub.Application/Gamma/Thing.cs")]
    [InlineData("ClinicHub.Application/Features/Thing.cs")]
    public void A_folder_of_no_module_and_no_shared_place_is_refused(string path) =>
        new ModuleBorders(Sample("", (path, "namespace Elsewhere; public class Thing { }")))
            .Problems.ShouldHaveSingleItem().ShouldStartWith(path);

    [Fact]
    [Trait("Case", "MOD-013")]
    public void A_table_whose_entity_belongs_to_no_module_is_refused() =>
        new ModuleBorders(Sample("", ("ClinicHub.Domain/Common/Loose.cs", """
            namespace ClinicHub.Domain.Common;
            public class Loose { }
            public interface IOther { Microsoft.EntityFrameworkCore.DbSet<Loose> LooseRows { get; } }
            """))).Problems.ShouldHaveSingleItem().ShouldContain("LooseRows");

    [Theory]
    [Trait("Case", "MOD-013")]
    [InlineData("public class Map : Microsoft.EntityFrameworkCore.IEntityTypeConfiguration<Common.Loose> { public void Configure(Microsoft.EntityFrameworkCore.Metadata.Builders.EntityTypeBuilder<Common.Loose> b) { } }")]
    [InlineData("public class Map { void M(Microsoft.EntityFrameworkCore.ModelBuilder b) => b.Entity<Common.Loose>(); }")]
    public void A_table_without_a_DbSet_whose_entity_belongs_to_no_module_is_refused(string map) =>
        new ModuleBorders(Sample("",
                ("ClinicHub.Domain/Common/Loose.cs", "namespace ClinicHub.Domain.Common; public class Loose { }"),
                ("ClinicHub.Domain/Beta/Map.cs", $"namespace ClinicHub.Domain.Beta; {map}")))
            .Problems.ShouldHaveSingleItem().ShouldEndWith("Domain.Common.Loose belongs to no module");

    [Fact]
    public void A_name_the_check_does_not_understand_is_refused_not_skipped() =>
        Check("private Unknown _unknown;").Problems.ShouldNotBeEmpty();

    // ---- Samples ----

    private const string A = "Application.Features.Alpha.AlphaService";
    private const string Service = "Application.Features.Beta.BetaService";
    private const string Using = "using ClinicHub.Application.Features.Beta;";

    /// <summary>A's service with this member, beside B.</summary>
    private static ModuleBorders Check(string member, string usings = Using) => new(Sample(member, usings));

    private static List<(string, string)> Sample(string member, params (string, string)[] more) => [.. Sample(member, Using), .. more];

    private static List<(string, string)> Sample(string member, string usings) =>
        Files($"{usings}\nnamespace ClinicHub.Application.Features.Alpha;\npublic class AlphaService {{ {member} }}");

    private static List<(string, string)> Files(string alphaService) =>
    [
        ("ClinicHub.Application/Features/Alpha/AlphaService.cs", alphaService),
        ("ClinicHub.Domain/Alpha/AlphaRow.cs", """
            namespace ClinicHub.Domain.Alpha;
            public class AlphaRow { public int Id { get; set; } }
            """),
        ("ClinicHub.Domain/Beta/BetaRow.cs", "namespace ClinicHub.Domain.Beta; public class BetaRow { public int Id { get; set; } }"),
        ("ClinicHub.Application/Features/Beta/BetaService.cs", """
            namespace ClinicHub.Application.Features.Beta;
            public interface IBeta { }
            public class BetaAttribute : Attribute { }
            public class BetaRules { }
            public class BetaService { public const string Key = "beta"; public int Count => 0; public static void Run() { } }
            """),
        ("ClinicHub.Application/Features/Beta/Contract/IBetaNames.cs", """
            namespace ClinicHub.Application.Features.Beta.Contract;
            public interface IBetaNames { BetaName Find(string text); }
            public record BetaName(string Text);
            """),
        ("ClinicHub.Application/Common/Shared.cs", """
            using ClinicHub.Application.Features.Beta;
            using ClinicHub.Domain.Alpha;
            using ClinicHub.Domain.Beta;
            using Microsoft.EntityFrameworkCore;
            namespace ClinicHub.Application.Common;
            public interface IAppDbContext { DbSet<AlphaRow> AlphaRows { get; } DbSet<BetaRow> BetaRows { get; } }
            public static class Text { public const string Empty = ""; }
            public static class Maker { public static BetaService Make() => null; public static void Take(BetaService beta) { } }
            """),
    ];

    // ---- The real source ----

    internal static List<(string Path, string Code)> Source()
    {
        var root = new DirectoryInfo(AppContext.BaseDirectory);
        while (!File.Exists(Path.Combine(root.FullName, "ClinicHub.sln")))
            root = root.Parent ?? throw new InvalidOperationException("ClinicHub.sln not found above " + AppContext.BaseDirectory);
        var files = Projects
            .SelectMany(project => Directory.EnumerateFiles(Path.Combine(root.FullName, project), "*.cs", SearchOption.AllDirectories))
            .Select(path => (Path: Path.GetRelativePath(root.FullName, path).Replace('\\', '/'), Full: path))
            .Where(f => !f.Path.Contains("/bin/") && !f.Path.Contains("/obj/") && !f.Path.Contains("/Migrations/"))
            .Select(f => (f.Path, File.ReadAllText(f.Full)))
            .ToList();
        files.Count.ShouldBeGreaterThan(200, "the backend's source files were not found from " + root.FullName);
        return files;
    }
}
