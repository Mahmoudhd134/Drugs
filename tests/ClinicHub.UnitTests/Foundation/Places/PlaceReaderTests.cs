using ClinicHub.Application.Common.Access;
using ClinicHub.Application.Features.Access.Contract;
using ClinicHub.Application.Features.Foundation.Contract;
using ClinicHub.Application.Features.Foundation.Places;
using ClinicHub.UnitTests.Architecture;
using ClinicHub.UnitTests.TestSupport;
using Microsoft.Extensions.DependencyInjection;
using Shouldly;

namespace ClinicHub.UnitTests.Foundation.Places;

/// <summary><see cref="IPlaceReader"/> (foundation tech § Places) with the example modules "Services and prices", "Forms" and "Printouts".</summary>
[Trait("Area", "access")]
public class PlaceReaderTests
{
    /// <summary>An example module at a place of the setup page: its line or its module's name, and what it says there.</summary>
    private interface IExample
    {
        object Line { get; }
    }

    private class Example<TQuestion, TAnswer>(object line, Func<TQuestion, IReadOnlyList<TAnswer>> says) : IAnnouncer<TQuestion, TAnswer>, IExample
    {
        public int Asked { get; private set; }
        public object Line => line;

        public async Task<IReadOnlyList<TAnswer>> AnnounceAsync(TQuestion question, CancellationToken cancellationToken)
        {
            Asked++;
            await Task.Yield();
            return says(question);
        }
    }

    private sealed class ExampleLine(Part line, Func<IReadOnlyList<SetupLineState>> says) : Example<NoQuestion, SetupLineState>(line, _ => says()), ISetupLine
    {
        public static ExampleLine Saying(Part line, string sentence) => new(line, () => [State(sentence)]);
        public static ExampleLine Broken(Part line) => new(line, () => throw new InvalidOperationException("The example can't answer."));
    }

    private static SetupLineState State(string sentence) => new(new Sentence(sentence));

    private static ExampleLine Services => ExampleLine.Saying(Part.Services, "exampleServices.count");
    private static ExampleLine Forms => ExampleLine.Saying(Part.Forms, "exampleForms.count");
    private static ExampleLine Printouts => ExampleLine.Saying(Part.Printouts, "examplePrintouts.count");

    private static ClinicInMemory With<TPlace>(params TPlace[] modules) where TPlace : class =>
        new()
        {
            Modules = services =>
            {
                TakeOutTheApplicationsOwn<TPlace>(services);
                foreach (var module in modules) AddReady(services, ((IExample)module).Line, module);
            },
        };

    /// <summary>What the application itself announces at a place comes and goes with its modules; these tests are about whoever they register.</summary>
    private static void TakeOutTheApplicationsOwn<TPlace>(IServiceCollection services)
    {
        foreach (var own in services.Where(s => s.ServiceType == typeof(TPlace) || !s.IsKeyedService && s.ImplementationInstance is AnnouncerLine line && line.Place == typeof(TPlace)).ToList())
            services.Remove(own);
    }

    /// <summary>What <c>AddAnnouncer</c> registers, for a module a test made itself.</summary>
    private static void AddReady<TPlace>(IServiceCollection services, object line, TPlace module) where TPlace : class
    {
        services.AddKeyedScoped<TPlace>(line, (_, _) => module);
        services.AddSingleton(new AnnouncerLine(typeof(TPlace), line, module.GetType()));
    }

    private static Task<IReadOnlyList<Announced<TAnswer>>> ReadAsync<TPlace, TQuestion, TAnswer>(ClinicInMemory clinic, TQuestion question,
        Part? only = null, CancellationToken cancellationToken = default) where TPlace : IAnnouncer<TQuestion, TAnswer>, IAtSetupLine =>
        clinic.AskAsync<IPlaceReader, IReadOnlyList<Announced<TAnswer>>>(reader => reader.ReadAsync<TPlace, TQuestion, TAnswer>(question, only, cancellationToken));

    private static Task<IReadOnlyList<Announced<SetupLineState>>> ReadLinesAsync(ISetupLine[] modules, Part? only = null, CancellationToken cancellationToken = default) =>
        ReadAsync<ISetupLine, NoQuestion, SetupLineState>(With(modules), NoQuestion.Value, only, cancellationToken);

    /// <summary>An answer as text: its line, then what it says or that it failed.</summary>
    private static IEnumerable<string> Shown(IReadOnlyList<Announced<SetupLineState>> lines) =>
        lines.Select(l => $"{l.Line}: {(l.Failed ? "failed" : "")}{string.Join(", ", l.Answers.Select(a => a.State.Key))}");

    [Theory]
    [Trait("Case", "PLACE-002")]
    [InlineData(false)]
    [InlineData(true)]
    public async Task The_lines_come_in_their_fixed_order_whatever_the_order_of_registration(bool turnedRound)
    {
        ISetupLine[] modules = [Printouts, Forms, Services];

        Shown(await ReadLinesAsync(turnedRound ? [.. modules.Reverse()] : modules))
            .ShouldBe(["Services: exampleServices.count", "Forms: exampleForms.count", "Printouts: examplePrintouts.count"]);
    }

    [Fact]
    [Trait("Case", "PLACE-003")]
    public async Task A_place_where_nobody_announces_reads_as_empty() => (await ReadLinesAsync([])).ShouldBeEmpty();

    [Fact]
    [Trait("Case", "PLACE-004")]
    public async Task One_that_throws_fails_in_its_own_place_and_the_others_stay()
    {
        Shown(await ReadLinesAsync([ExampleLine.Broken(Part.Printouts), Forms, Services]))
            .ShouldBe(["Services: exampleServices.count", "Forms: exampleForms.count", "Printouts: failed"]);
        Shown(await ReadLinesAsync([Printouts, Forms, ExampleLine.Broken(Part.Services)]))
            .ShouldBe(["Services: failed", "Forms: exampleForms.count", "Printouts: examplePrintouts.count"]);
    }

    [Fact]
    [Trait("Case", "PLACE-004")]
    public async Task One_line_is_asked_again_alone()
    {
        var (services, printouts) = (Services, Printouts);

        Shown(await ReadLinesAsync([printouts, services], only: Part.Printouts)).ShouldBe(["Printouts: examplePrintouts.count"]);

        (services.Asked, printouts.Asked).ShouldBe((0, 1));
    }

    [Fact]
    [Trait("Case", "PLACE-006")]
    public async Task When_all_throw_each_has_its_failed_entry() =>
        Shown(await ReadLinesAsync([ExampleLine.Broken(Part.Printouts), ExampleLine.Broken(Part.Services), ExampleLine.Broken(Part.Forms)]))
            .ShouldBe(["Services: failed", "Forms: failed", "Printouts: failed"]);

    private static readonly Act Seen = new() { Who = new ActWho.EveryStaffMember(), Feature = Feature.Base, Part = Part.Setup };

    private sealed class CannotBeBuilt : ISetupLine
    {
        public CannotBeBuilt() => throw new InvalidOperationException("The example can't be built.");
        public Task<IReadOnlyList<SetupLineState>> AnnounceAsync(NoQuestion question, CancellationToken cancellationToken) => throw new NotSupportedException();
    }

    private sealed class LacksItsService(IFormattable missing) : ISetupLine
    {
        public Task<IReadOnlyList<SetupLineState>> AnnounceAsync(NoQuestion question, CancellationToken cancellationToken) => throw new NotSupportedException(missing.ToString());
    }

    [Theory]
    [Trait("Case", "PLACE-033")]
    [InlineData("a constructor that throws")]
    [InlineData("a service nobody registered")]
    [InlineData("null")]
    [InlineData("a null task")]
    public async Task One_that_cannot_be_built_or_gives_null_fails_at_its_own_line_and_the_others_stay(string fault)
    {
        var (services, printouts) = (Services, Printouts);
        var clinic = new ClinicInMemory
        {
            Modules = all =>
            {
                TakeOutTheApplicationsOwn<ISetupLine>(all);
                AddReady<ISetupLine>(all, Part.Printouts, printouts);
                AddReady<ISetupLine>(all, Part.Services, services);
                _ = fault switch
                {
                    "a constructor that throws" => all.AddAnnouncer<ISetupLine, CannotBeBuilt>(Part.Forms, Seen),
                    "a service nobody registered" => all.AddAnnouncer<ISetupLine, LacksItsService>(Part.Forms, Seen),
                    "null" => Ready(all, new ExampleLine(Part.Forms, () => null)),
                    _ => Ready(all, new GivesNoTask()),
                };
            },
        };

        Shown(await ReadAsync<ISetupLine, NoQuestion, SetupLineState>(clinic, NoQuestion.Value))
            .ShouldBe(["Services: exampleServices.count", "Forms: failed", "Printouts: examplePrintouts.count"]);
        Shown(await ReadAsync<ISetupLine, NoQuestion, SetupLineState>(clinic, NoQuestion.Value, only: Part.Forms)).ShouldBe(["Forms: failed"]);
        (services.Asked, printouts.Asked).ShouldBe((1, 1), "asked again, it alone");

        static IServiceCollection Ready(IServiceCollection all, ISetupLine module)
        {
            AddReady(all, Part.Forms, module);
            return all;
        }
    }

    private sealed class GivesNoTask : ISetupLine
    {
        public Task<IReadOnlyList<SetupLineState>> AnnounceAsync(NoQuestion question, CancellationToken cancellationToken) => null;
    }

    [Fact]
    [Trait("Case", "PLACE-033")]
    public async Task One_line_that_failed_answers_when_it_is_asked_again_and_works()
    {
        var works = false;
        var forms = new ExampleLine(Part.Forms, () => works ? [State("exampleForms.count")] : throw new InvalidOperationException("The example can't answer yet."));
        Shown(await ReadLinesAsync([Services, forms], only: Part.Forms)).ShouldBe(["Forms: failed"]);

        works = true;

        Shown(await ReadLinesAsync([Services, forms], only: Part.Forms)).ShouldBe(["Forms: exampleForms.count"]);
    }

    [Fact]
    [Trait("Case", "PLACE-008")]
    public async Task A_cancelled_request_goes_up_and_asks_nobody_else()
    {
        using var request = new CancellationTokenSource();
        var printouts = Printouts;
        var cancelled = new ExampleLine(Part.Forms, () =>
        {
            request.Cancel();
            throw new OperationCanceledException(request.Token);
        });

        await Should.ThrowAsync<OperationCanceledException>(() => ReadLinesAsync([Services, cancelled, printouts], cancellationToken: request.Token));

        printouts.Asked.ShouldBe(0);
    }

    [Fact]
    [Trait("Case", "PLACE-008")]
    public async Task A_module_that_gives_up_by_itself_is_a_failed_part_the_request_goes_on() =>
        Shown(await ReadLinesAsync([new ExampleLine(Part.Services, () => throw new OperationCanceledException()), Forms]))
            .ShouldBe(["Services: failed", "Forms: exampleForms.count"]);

    [Fact]
    [Trait("Case", "PLACE-011")]
    public async Task A_module_taken_out_leaves_no_entry()
    {
        Shown(await ReadLinesAsync([Services, Forms, Printouts])).ShouldContain(line => line.StartsWith("Forms"));
        Shown(await ReadLinesAsync([Services, Printouts])).ShouldBe(["Services: exampleServices.count", "Printouts: examplePrintouts.count"]);
    }

    // ---- Every place ----

    private sealed class ExampleLeft(SetupLeft says) : Example<NoQuestion, SetupLeft>(Part.Services, _ => [says]), ISetupLeft;
    private sealed class ExampleDownload(DownloadPart says) : Example<NoQuestion, DownloadPart>("examples", _ => [says]), IDownloadPart;
    private sealed class ExampleOpenWork(OpenWorkOf of, OpenWork says) : Example<OpenWorkOf, OpenWork>("examples", q => q == of ? [says] : []), IOpenWork;
    private sealed class ExampleFields(PaperField says) : Example<NoQuestion, PaperField>("examples", _ => [says]), IPaperFields;
    private sealed class ExampleWorthALook(WorthALookOn on, WorthALook says) : Example<WorthALookOn, WorthALook>("examples", q => q == on ? [says] : []), IWorthALook;
    private sealed class ExampleCopied(CopiedSetup says) : Example<NoQuestion, CopiedSetup>("examples", _ => [says]), ICopiedSetup;

    private static Task<IReadOnlyList<AnnouncedByModule<TAnswer>>> ReadByModuleAsync<TPlace, TQuestion, TAnswer>(ClinicInMemory clinic, TQuestion question,
        string only = null) where TPlace : IAnnouncer<TQuestion, TAnswer>, IByModule =>
        clinic.AskAsync<IPlaceReader, IReadOnlyList<AnnouncedByModule<TAnswer>>>(reader => reader.ReadByModuleAsync<TPlace, TQuestion, TAnswer>(question, only));

    /// <summary>Nobody announces: empty. Then the module does: its one announcement, whole.</summary>
    private static async Task ShouldCarryAsync<TPlace, TQuestion, TAnswer>(TPlace module, TQuestion question, TAnswer said) where TPlace : class, IAnnouncer<TQuestion, TAnswer>, IByModule
    {
        (await ReadByModuleAsync<TPlace, TQuestion, TAnswer>(With<TPlace>(), question)).ShouldBeEmpty(typeof(TPlace).Name);

        var one = (await ReadByModuleAsync<TPlace, TQuestion, TAnswer>(With(module), question)).ShouldHaveSingleItem();
        (one.Module, one.Failed).ShouldBe(("examples", false));
        one.Answers.ShouldHaveSingleItem().ShouldBe(said);
    }

    [Fact]
    [Trait("Case", "PLACE-012")]
    public async Task Every_place_reads_with_nobody_announced_and_gives_an_announcement_back_whole()
    {
        var eight = new Sentence("exampleServices.count", new Dictionary<string, object> { ["count"] = 8 });
        var day = new DateOnly(2027, 1, 2);

        var left = new SetupLeft(eight, "setup/services", BlocksHandover: true);
        (await ReadAsync<ISetupLeft, NoQuestion, SetupLeft>(With<ISetupLeft>(), NoQuestion.Value)).ShouldBeEmpty();
        var one = (await ReadAsync<ISetupLeft, NoQuestion, SetupLeft>(With<ISetupLeft>(new ExampleLeft(left)), NoQuestion.Value)).ShouldHaveSingleItem();
        (one.Line, one.Failed).ShouldBe((Part.Services, false));
        one.Answers.ShouldHaveSingleItem().ShouldBe(left);

        var download = new DownloadPart("services.csv", ["name", "price"], ["terms.pdf"], HoldsDoctorsWords: true);
        await ShouldCarryAsync<IDownloadPart, NoQuestion, DownloadPart>(new ExampleDownload(download), NoQuestion.Value, download);

        var work = new OpenWork(eight, 8, "setup/services", [OpenWorkChoice.Move, OpenWorkChoice.Leave]);
        await ShouldCarryAsync<IOpenWork, OpenWorkOf, OpenWork>(new ExampleOpenWork(new OpenWorkOf(3), work), new OpenWorkOf(3), work);

        var field = new PaperField("service", new Sentence("field.name"), new Sentence("field.example"), new Sentence("field.emptyWhen"));
        await ShouldCarryAsync<IPaperFields, NoQuestion, PaperField>(new ExampleFields(field), NoQuestion.Value, field);

        var worth = new WorthALook(eight, day, "Amal", "setup/services", IsMoney: true);
        await ShouldCarryAsync<IWorthALook, WorthALookOn, WorthALook>(new ExampleWorthALook(new WorthALookOn(day), worth), new WorthALookOn(day), worth);

        var copied = new CopiedSetup("service", ["form"], ["price"]);
        await ShouldCarryAsync<ICopiedSetup, NoQuestion, CopiedSetup>(new ExampleCopied(copied), NoQuestion.Value, copied);
    }

    private sealed class ExampleOfModule(string module, Func<IReadOnlyList<OpenWork>> says) : Example<OpenWorkOf, OpenWork>(module, _ => says()), IOpenWork;

    [Fact]
    [Trait("Case", "PLACE-039")]
    public async Task Modules_without_a_line_on_the_setup_page_answer_in_the_order_of_their_names_and_one_that_fails_leaves_the_others()
    {
        static OpenWork Open(string sentence) => new(new Sentence(sentence), 1, "examples", []);
        var works = false;
        IOpenWork[] modules =
        [
            new ExampleOfModule("visits", () => [Open("exampleVisits.open")]),
            new ExampleOfModule("payments", () => works ? [Open("examplePayments.open")] : throw new InvalidOperationException("The example can't answer.")),
            new ExampleOfModule("booking", () => [Open("exampleBooking.open")]),
        ];
        static IEnumerable<string> Shown(IReadOnlyList<AnnouncedByModule<OpenWork>> all) =>
            all.Select(a => $"{a.Module}: {(a.Failed ? "failed" : "")}{string.Join(", ", a.Answers.Select(w => w.What.Key))}");

        Shown(await ReadByModuleAsync<IOpenWork, OpenWorkOf, OpenWork>(With(modules), new OpenWorkOf(3)))
            .ShouldBe(["booking: exampleBooking.open", "payments: failed", "visits: exampleVisits.open"]);

        works = true;
        Shown(await ReadByModuleAsync<IOpenWork, OpenWorkOf, OpenWork>(With(modules), new OpenWorkOf(3), only: "payments")).ShouldBe(["payments: examplePayments.open"]);
    }

    [Fact]
    [Trait("Case", "PLACE-029")]
    public void The_applications_assemblies_hold_no_example()
    {
        ActDeclarationsTests.ApplicationTypes.Where(t => t.Name.StartsWith("Example", StringComparison.OrdinalIgnoreCase)).ShouldBeEmpty();
        ActDeclarationsTests.ApplicationTypes.Select(t => t.Assembly).Distinct().SelectMany(a => a.GetReferencedAssemblies())
            .ShouldNotContain(a => a.Name!.StartsWith("ClinicHub.") && a.Name.EndsWith("Tests"));
    }
}
