using System.Text.RegularExpressions;
using ClinicHub.UnitTests.Architecture;
using Microsoft.CodeAnalysis.CSharp;
using Microsoft.CodeAnalysis.CSharp.Syntax;
using Shouldly;

namespace ClinicHub.UnitTests.Platform;

/// <summary>A clinic's trial mark never changes (clinic-scoping tech § Data model). A save refuses it; a bulk update or SQL would pass by that, so none may name it.</summary>
[Trait("Area", "admin")]
public partial class TrialMarkWritesTests
{
    [GeneratedRegex(@"\bIsTrial\b")]
    private static partial Regex Mark();

    [GeneratedRegex("^(ExecuteUpdate|ExecuteSql|FromSql|SqlQuery)")]
    private static partial Regex PastTheSave();

    /// <summary>The bulk updates and the SQL in the code that name the mark.</summary>
    private static List<string> WritesOf(string path, string code)
    {
        var root = CSharpSyntaxTree.ParseText(code).GetRoot();
        var calls = root.DescendantNodes().OfType<InvocationExpressionSyntax>()
            .Where(call => call.Expression is MemberAccessExpressionSyntax { Name.Identifier.Text: var name } && PastTheSave().IsMatch(name))
            .Select(call => call.ArgumentList.ToString());
        var commands = root.DescendantNodes().OfType<AssignmentExpressionSyntax>()
            .Where(set => set.Left.ToString().EndsWith("CommandText", StringComparison.Ordinal)).Select(set => set.Right.ToString());
        return calls.Concat(commands).Where(text => Mark().IsMatch(text)).Select(text => $"{path}: {text}").ToList();
    }

    [Fact]
    [Trait("Case", "TRIAL-007")]
    public void No_bulk_update_and_no_sql_of_the_application_names_the_mark() =>
        ModuleBordersTests.Source().SelectMany(file => WritesOf(file.Path, file.Code)).ShouldBeEmpty();

    [Theory]
    [Trait("Case", "TRIAL-007")]
    [InlineData("await db.Clinics.ExecuteUpdateAsync(s => s.SetProperty(c => c.IsTrial, true));", 1)]
    [InlineData("await db.Database.ExecuteSqlAsync($\"\"\"UPDATE \"Clinics\" SET \"IsTrial\" = true\"\"\");", 1)]
    [InlineData("command.CommandText = \"UPDATE Clinics SET IsTrial = true\";", 1)]
    [InlineData("await db.Clinics.Where(c => c.IsTrial).ExecuteUpdateAsync(s => s.SetProperty(c => c.Name, name));", 0)]
    [InlineData("await rows.ExecuteUpdateAsync(s => s.SetProperty(r => r.IsTrialAnswer, true));", 0)]
    public void The_check_itself_sees_such_a_write_and_no_other(string code, int found) => WritesOf("example", code).Count.ShouldBe(found);
}
