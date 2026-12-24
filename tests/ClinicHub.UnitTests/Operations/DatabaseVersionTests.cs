using ClinicHub.Infrastructure.Database;
using Shouldly;

namespace ClinicHub.UnitTests.Operations;

/// <summary>The oldest PostgreSQL the application starts on (tech overview § Migrations).</summary>
[Trait("Area", "operations")]
public class DatabaseVersionTests
{
    [Theory]
    [Trait("Case", "RUN-014")]
    [InlineData("14.19")]
    [InlineData("9.6")]
    public void On_an_older_server_the_sentence_names_what_is_needed_and_what_is_there(string version)
    {
        var message = Should.Throw<InvalidOperationException>(() => DatabaseVersion.Check(Version.Parse(version))).Message;

        message.ShouldContain("PostgreSQL 15");
        message.ShouldContain(version);
    }

    [Theory]
    [Trait("Case", "RUN-014")]
    [InlineData("15.0")]
    [InlineData("18.1")]
    public void On_15_and_newer_it_starts(string version) => Should.NotThrow(() => DatabaseVersion.Check(Version.Parse(version)));
}
