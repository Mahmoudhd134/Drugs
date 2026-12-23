using ClinicHub.Application.Common.Access;
using ClinicHub.Application.Features.Foundation.Contract;
using Shouldly;

namespace ClinicHub.UnitTests.Architecture;

/// <summary>The lines modules announce on (docs/features/foundation/tech.md § Places): the real assemblies, then a small example per fault.</summary>
[Trait("Area", "access")]
public class AnnouncedLinesTests
{
    private abstract class Announces(Part line) : ISetupLine
    {
        public Part Line => line;
        public Task<IReadOnlyList<SetupLineState>> AnnounceAsync(NoQuestion question, CancellationToken cancellationToken) => throw new NotSupportedException();
    }

    private sealed class Services() : Announces(Part.Services);
    private sealed class Forms() : Announces(Part.Forms);
    private sealed class OtherForms() : Announces(Part.Forms);
    private sealed class LastLine() : Announces(Part.MoreFeatures);
    private sealed class FirstLine() : Announces(Part.Staff);
    private sealed class OnTheMenu() : Announces(Part.Setup);
    private sealed class OnNoPart() : Announces((Part)99);

    /// <summary>Another place than the setup lines, with a service it would be given.</summary>
    private sealed class LeftInForms(IServiceProvider services) : ISetupLeft
    {
        public Part Line => Part.Forms;
        public Task<IReadOnlyList<SetupLeft>> AnnounceAsync(NoQuestion question, CancellationToken cancellationToken) => throw new NotSupportedException(services.ToString());
    }

    private static string Name<T>() => ActDeclarations.Name(typeof(T));

    [Fact]
    [Trait("Case", "PLACE-010")]
    [Trait("Case", "ACT-038")]
    public void The_applications_own_modules_announce_on_setup_lines_one_on_each() =>
        AnnouncedLines.Of(ActDeclarationsTests.ApplicationTypes).ShouldBeEmpty();

    [Fact]
    [Trait("Case", "PLACE-010")]
    public void An_announcement_on_what_is_no_setup_line_is_refused_and_named()
    {
        AnnouncedLines.Of([typeof(Services), typeof(OnTheMenu)]).ShouldBe([$"{Name<OnTheMenu>()}: Setup is no line of the setup page"]);
        AnnouncedLines.Of([typeof(OnNoPart)]).ShouldBe([$"{Name<OnNoPart>()}: 99 is no line of the setup page"]);
        // The first and the last line of the page
        AnnouncedLines.Of([typeof(FirstLine), typeof(LastLine)]).ShouldBeEmpty();
    }

    [Fact]
    [Trait("Case", "PLACE-010")]
    public void Two_modules_on_one_line_are_refused_and_both_named()
    {
        AnnouncedLines.Of([typeof(Forms), typeof(Services), typeof(OtherForms)]).ShouldBe([$"{Name<Forms>()} and {Name<OtherForms>()}: two modules on the line Forms"]);
        AnnouncedLines.Of([typeof(Forms), typeof(Services), typeof(LeftInForms)]).ShouldBeEmpty("a module's line and what it says at another place");
    }
}
