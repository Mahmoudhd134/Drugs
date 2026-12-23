#nullable enable

using System.Collections.Concurrent;
using Microsoft.CodeAnalysis;
using Microsoft.CodeAnalysis.CSharp;
using Microsoft.CodeAnalysis.CSharp.Syntax;

namespace ClinicHub.UnitTests.Architecture;

/// <summary>
/// The uses of one backend module by another (docs/design/architecture.md § 3.7 "Module borders"), found by compiling the
/// source files and asking what every name in them stands for: so also a use inside a method body, a constant, a table
/// read through the database context and a type that is never written (<c>var</c>, <c>new()</c>).
/// A use counts from top-level type to top-level type; a table counts apart from its entity's type.
/// </summary>
public sealed class ModuleBorders
{
    /// <summary>API folders named after a part of their module; every other one has its module's name.</summary>
    private static readonly Dictionary<string, string> ApiParts = new() { ["Drugs"] = "Catalog", ["Protocols"] = "Catalog" };

    /// <summary>The folders that belong to no module, open to all; so are the files at a project's root.</summary>
    private static readonly string[] Shared =
    [
        "ClinicHub.Domain/Common/",
        "ClinicHub.Application/Common/",
        "ClinicHub.Infrastructure/Database/",
        "ClinicHub.Infrastructure/Migrations/",
        "ClinicHub.Api/Controllers/",
        "ClinicHub.Api/Errors/",
        "ClinicHub.Api/Shared/",
    ];

    private const string Features = "ClinicHub.Application/Features/";
    private const string Configurations = "ClinicHub.Infrastructure/Database/Configurations/";

    /// <summary>The namespaces the SDK imports by itself (ImplicitUsings), for the class libraries and the API.</summary>
    private const string ImplicitUsings = """
        global using System;
        global using System.Collections.Generic;
        global using System.IO;
        global using System.Linq;
        global using System.Net.Http;
        global using System.Net.Http.Json;
        global using System.Threading;
        global using System.Threading.Tasks;
        global using Microsoft.AspNetCore.Builder;
        global using Microsoft.AspNetCore.Hosting;
        global using Microsoft.AspNetCore.Http;
        global using Microsoft.AspNetCore.Routing;
        global using Microsoft.Extensions.Configuration;
        global using Microsoft.Extensions.DependencyInjection;
        global using Microsoft.Extensions.Hosting;
        global using Microsoft.Extensions.Logging;
        """;

    /// <summary>What the test host runs on: the framework and every package, without the application's own assemblies.</summary>
    private static readonly Lazy<IReadOnlyList<MetadataReference>> References = new(() =>
        ((string)AppContext.GetData("TRUSTED_PLATFORM_ASSEMBLIES")!).Split(Path.PathSeparator)
            .Where(path => !Path.GetFileName(path).StartsWith("ClinicHub.", StringComparison.Ordinal))
            .Select(path => (MetadataReference)MetadataReference.CreateFromFile(path))
            .ToList());

    private sealed record Place(string Module, bool Contract);

    private readonly CSharpCompilation _compilation;
    private readonly HashSet<string> _modules;
    private readonly HashSet<INamedTypeSymbol> _entities = new(SymbolEqualityComparer.Default);
    /// <summary>The entities and what EF stores through them: an owned type, a navigation, a value kept as JSON.</summary>
    private readonly HashSet<INamedTypeSymbol> _stored = new(SymbolEqualityComparer.Default);
    /// <summary>The name of the <c>DbSet</c> property of an entity that has one.</summary>
    private readonly Dictionary<INamedTypeSymbol, string> _tables = new(SymbolEqualityComparer.Default);
    private readonly ConcurrentDictionary<string, byte> _crossings = new();
    private readonly ConcurrentDictionary<string, byte> _problems = new();

    /// <summary>Every use of another module outside its contract, as <c>from -> to</c>, sorted.</summary>
    public IReadOnlyList<string> Crossings { get; }

    /// <summary>What no list can allow: a folder or a table of no module, a contract holding what it must not, a name not understood.</summary>
    public IReadOnlyList<string> Problems { get; }

    /// <param name="files">Paths from the repository's root, with '/', and their code.</param>
    public ModuleBorders(IReadOnlyCollection<(string Path, string Code)> files)
    {
        _modules = files.Where(f => f.Path.StartsWith(Features, StringComparison.Ordinal))
            .Select(f => f.Path[Features.Length..].Split('/')).Where(p => p.Length > 1).Select(p => p[0]).ToHashSet();
        var options = new CSharpParseOptions(LanguageVersion.Latest);
        _compilation = CSharpCompilation.Create("Borders",
            files.AsParallel().Select(f => CSharpSyntaxTree.ParseText(f.Code, options, f.Path)).ToList()
                .Append(CSharpSyntaxTree.ParseText(ImplicitUsings, options, "ImplicitUsings.cs")),
            References.Value, new CSharpCompilationOptions(OutputKind.ConsoleApplication));

        foreach (var (path, _) in files)
            if (PlaceOf(path) is null && !IsShared(path))
                _problems.TryAdd($"{path}: its folder is no module of {Features} and no shared place", 0);
        FindEntities();
        _compilation.SyntaxTrees.AsParallel().ForAll(Read);

        Crossings = _crossings.Keys.Order(StringComparer.Ordinal).ToList();
        Problems = _problems.Keys.Order(StringComparer.Ordinal).ToList();
    }

    /// <summary>What is wrong against the written list: a use not in it, an entry that no longer matches a use, one repeated or out of order.</summary>
    public IReadOnlyList<string> Against(IReadOnlyList<string> list) =>
    [
        .. Problems,
        .. Crossings.Except(list).Select(c => $"new use of another module: {c}"),
        .. list.Except(Crossings).Select(c => $"no such use any more, remove it from the list: {c}"),
        .. list.Zip(list.Skip(1)).Where(pair => string.CompareOrdinal(pair.First, pair.Second) >= 0)
            .Select(pair => $"repeated or out of order in the list: {pair.Second}"),
    ];

    private static bool IsShared(string path) =>
        path.Count(c => c == '/') < 2 && !path.StartsWith(Features, StringComparison.Ordinal)
        || !path.StartsWith(Configurations, StringComparison.Ordinal) && Shared.Any(s => path.StartsWith(s, StringComparison.Ordinal))
        || path.StartsWith(Configurations + "Common/", StringComparison.Ordinal);

    /// <summary>The module a file belongs to; null in a shared place, and in a folder nobody owns.</summary>
    private Place? PlaceOf(string path)
    {
        string? Folder(string root) => path.StartsWith(root, StringComparison.Ordinal) && path[root.Length..].Split('/') is { Length: > 1 } parts ? parts[0] : null;

        var name = Folder(Features) ?? Folder(Configurations) ?? Folder("ClinicHub.Domain/") ?? Folder("ClinicHub.Infrastructure/");
        if (name is null && Folder("ClinicHub.Api/Features/") is { } part) name = ApiParts.GetValueOrDefault(part, part);
        return name is not null && _modules.Contains(name) ? new Place(name, path.StartsWith($"{Features}{name}/Contract/", StringComparison.Ordinal)) : null;
    }

    private Place? PlaceOf(ISymbol symbol) =>
        symbol.DeclaringSyntaxReferences.Select(r => PlaceOf(r.SyntaxTree.FilePath)).FirstOrDefault(p => p is not null);

    /// <summary>
    /// What is stored: the rows of a <c>DbSet</c> property, what an <c>IEntityTypeConfiguration</c> configures, and what the
    /// model builder is told of (<c>Entity&lt;T&gt;()</c>). Each belongs to a module, and none, nor a type stored through one, to a contract.
    /// </summary>
    private void FindEntities()
    {
        foreach (var type in _compilation.GetSymbolsWithName(_ => true, SymbolFilter.Type).OfType<INamedTypeSymbol>())
        {
            foreach (var set in type.GetMembers().OfType<IPropertySymbol>())
                if (RowOf(set) is { } row)
                {
                    Store(row, $"table {set.Name}");
                    _tables.TryAdd(row, set.Name);
                }
            foreach (var configuration in type.AllInterfaces.Where(i => i.Name == "IEntityTypeConfiguration"))
                if (configuration.TypeArguments[0] is INamedTypeSymbol configured && configured.Locations.Any(l => l.IsInSource))
                    Store(configured, $"configured by {Name(type)}");
        }
        foreach (var tree in _compilation.SyntaxTrees)
        {
            var calls = tree.GetRoot().DescendantNodes().OfType<GenericNameSyntax>().Where(n => n.Identifier.Text == "Entity").ToList();
            if (calls.Count == 0) continue;
            var model = _compilation.GetSemanticModel(tree);
            foreach (var call in calls)
                if (model.GetSymbolInfo(call).Symbol is IMethodSymbol { ContainingType.Name: "ModelBuilder" } method
                    && method.TypeArguments[0] is INamedTypeSymbol built)
                    Store(built, $"built in {tree.FilePath}");
        }

        _stored.UnionWith(_entities);
        for (var queue = new Queue<INamedTypeSymbol>(_stored); queue.TryDequeue(out var type);)
        {
            if (PlaceOf(type) is { Contract: true })
                _problems.TryAdd($"{Name(type)}: a contract never holds a stored type", 0);
            foreach (var part in type.GetMembers().OfType<IPropertySymbol>().SelectMany(p => Parts(p.Type)))
                if (part.TypeKind is TypeKind.Class or TypeKind.Struct && part.Locations.Any(l => l.IsInSource) && _stored.Add(part))
                    queue.Enqueue(part);
        }
    }

    private void Store(INamedTypeSymbol row, string how)
    {
        _entities.Add(row);
        if (PlaceOf(row) is null) _problems.TryAdd($"{how}: {Name(row)} belongs to no module", 0);
    }

    private static bool IsEfSet(ITypeSymbol? type) => type is INamedTypeSymbol { Name: "DbSet", TypeArguments.Length: 1 };

    /// <summary>A query over rows: <c>IQueryable</c> and all that is one (<c>DbSet</c>, an ordered or an including query).</summary>
    private static bool IsQuery(INamedTypeSymbol type) =>
        type.Name is "IQueryable" or "DbSet" || type.AllInterfaces.Any(i => i.Name == "IQueryable");

    private static INamedTypeSymbol? RowOf(IPropertySymbol property) =>
        IsEfSet(property.Type) ? ((INamedTypeSymbol)property.Type).TypeArguments[0] as INamedTypeSymbol : null;

    private void Read(SyntaxTree tree)
    {
        var model = _compilation.GetSemanticModel(tree);
        // A name the compiler doesn't know could hide a use: the check must not pass half blind
        foreach (var unknown in model.GetDiagnostics().Where(d => d.Id is "CS0103" or "CS0234" or "CS0246" or "CS1061"))
            _problems.TryAdd($"not understood: {unknown}", 0);
        if (PlaceOf(tree.FilePath) is not { } here) return;

        foreach (var node in tree.GetRoot().DescendantNodes(n => n is not UsingDirectiveSyntax))
        {
            if (here.Contract && node is ClassDeclarationSyntax or StructDeclarationSyntax)
                _problems.TryAdd($"{tree.FilePath}: a contract holds interfaces and small records only", 0);
            if (node is not (SimpleNameSyntax or BaseObjectCreationExpressionSyntax)) continue;
            var from = node.AncestorsAndSelf().OfType<BaseTypeDeclarationSyntax>().LastOrDefault() is { } type ? model.GetDeclaredSymbol(type)
                : node.AncestorsAndSelf().OfType<DelegateDeclarationSyntax>().LastOrDefault() is { } d ? model.GetDeclaredSymbol(d) : null;
            if (from is null) continue;
            foreach (var (used, to) in UsesOf(model, node))
            {
                if (here.Contract && (_stored.Contains(used) || IsQuery(used)))
                    _problems.TryAdd($"{Name(from)}: a contract never shows a stored type or a query ({used.Name})", 0);
                if (PlaceOf(used) is { } there && there.Module != here.Module && !there.Contract)
                    _crossings.TryAdd($"{Name(from)} -> {to}", 0);
            }
        }
    }

    /// <summary>The types a name or a <c>new()</c> uses, with how each is written in the list.</summary>
    private IEnumerable<(INamedTypeSymbol Type, string To)> UsesOf(SemanticModel model, SyntaxNode node)
    {
        var info = model.GetSymbolInfo(node);
        foreach (var symbol in info.Symbol is { } one ? [one] : info.CandidateSymbols.ToArray())
        {
            if (symbol is ITypeSymbol type)
            {
                // Also what a `var` stands for, with its type arguments
                foreach (var part in Parts(type)) yield return (part, Name(part));
                continue;
            }
            if (symbol.ContainingType is { } owner) yield return (Outermost(owner), Name(owner));
            // db.Set<Row>() reads the table as its DbSet property does; a table without one is written with its entity's name
            if (symbol is IMethodSymbol { Name: "Set", ContainingType.Name: "DbContext", TypeArguments: [INamedTypeSymbol set] })
                yield return (set, $"table {_tables.GetValueOrDefault(set, set.Name)}");
            if (symbol is not IPropertySymbol property) continue;
            if (RowOf(property) is { } row) yield return (row, $"table {property.Name}");
            // A navigation reads the other entity's table even when nothing of it is named
            else foreach (var part in Parts(property.Type).Where(_entities.Contains)) yield return (part, Name(part));
        }
    }

    private static IEnumerable<INamedTypeSymbol> Parts(ITypeSymbol type) => type switch
    {
        IArrayTypeSymbol array => Parts(array.ElementType),
        INamedTypeSymbol named => named.TypeArguments.SelectMany(Parts).Prepend(Outermost(named)),
        _ => [],
    };

    private static INamedTypeSymbol Outermost(INamedTypeSymbol type)
    {
        while (type.ContainingType is { } outer) type = outer;
        return type.OriginalDefinition;
    }

    private static string Name(INamedTypeSymbol type)
    {
        var name = Outermost(type).ToDisplayString();
        return name.StartsWith("ClinicHub.", StringComparison.Ordinal) ? name["ClinicHub.".Length..] : name;
    }
}
