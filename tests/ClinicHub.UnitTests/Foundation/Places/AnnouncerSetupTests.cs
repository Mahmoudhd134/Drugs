using ClinicHub.Application;
using ClinicHub.Application.Common.Access;
using ClinicHub.Application.Features.Access.Contract;
using ClinicHub.Application.Features.Foundation.Contract;
using ClinicHub.Application.Features.Foundation.Places;
using ClinicHub.UnitTests.Architecture;
using ClinicHub.UnitTests.TestSupport;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Shouldly;

namespace ClinicHub.UnitTests.Foundation.Places;

/// <summary>How a module registers what it announces, and at which line (foundation tech § Places). Every mistake is loud and names who made it.</summary>
[Trait("Area", "access")]
public class AnnouncerSetupTests
{
    private abstract class Says<TAnswer> : IAnnouncer<NoQuestion, TAnswer>
    {
        public Task<IReadOnlyList<TAnswer>> AnnounceAsync(NoQuestion question, CancellationToken cancellationToken) => Task.FromResult<IReadOnlyList<TAnswer>>([]);
    }

    private static readonly Act Seen = new() { Who = new ActWho.EveryStaffMember(), Feature = Feature.Base, Part = Part.Setup };

    private sealed class ExampleForms : Says<SetupLineState>, ISetupLine;
    private sealed class OtherForms : Says<SetupLineState>, ISetupLine;
    private sealed class LeftInForms : Says<SetupLeft>, ISetupLeft;

    private sealed class ExampleUses : IUsedIn
    {
        public Task<IReadOnlyList<Use>> AnnounceAsync(Subject question, CancellationToken cancellationToken) => Task.FromResult<IReadOnlyList<Use>>([]);
    }

    private static ServiceCollection New => [];

    [Fact]
    [Trait("Case", "PLACE-010")]
    public void The_applications_own_announcers_are_registered_each_at_its_line()
    {
        var services = New;
        services.AddApplication(new ConfigurationBuilder().Build());
        var registered = services.Where(s => s.IsKeyedService && s.KeyedImplementationType is not null).Select(s => s.KeyedImplementationType).ToList();

        var forgotten = ActDeclarationsTests.ApplicationTypes
            .Where(t => t is { IsAbstract: false, IsInterface: false } && t.GetInterfaces().Any(i => i.IsGenericType && i.GetGenericTypeDefinition() == typeof(IAnnouncer<,>)))
            .Except(registered).Select(ActDeclarations.Name);

        forgotten.ShouldBeEmpty("an announcer nobody registered is asked by nobody");
    }

    [Theory]
    [Trait("Case", "PLACE-010")]
    [InlineData(Part.DayList)]
    [InlineData(Part.Setup)]
    [InlineData((Part)99)]
    public void At_what_is_no_line_of_the_setup_page_it_throws_and_names_the_module(Part line) =>
        Should.Throw<InvalidOperationException>(() => New.AddAnnouncer<ISetupLine, ExampleForms>(line, Seen)).Message.ShouldContain(nameof(ExampleForms));

    [Fact]
    [Trait("Case", "PLACE-010")]
    public void The_first_and_the_last_line_of_the_page_are_taken() =>
        New.AddAnnouncer<ISetupLine, ExampleForms>(Part.Staff, Seen).AddAnnouncer<ISetupLine, OtherForms>(Part.MoreFeatures, Seen).ShouldNotBeEmpty();

    private sealed class ExampleLeftOpen : IOpenWork
    {
        public Task<IReadOnlyList<OpenWork>> AnnounceAsync(OpenWorkOf question, CancellationToken cancellationToken) => Task.FromResult<IReadOnlyList<OpenWork>>([]);
    }

    private sealed class ExampleLook : IWorthALook
    {
        public Task<IReadOnlyList<WorthALook>> AnnounceAsync(WorthALookOn question, CancellationToken cancellationToken) => Task.FromResult<IReadOnlyList<WorthALook>>([]);
    }

    private sealed class ExampleDownload : Says<DownloadPart>, IDownloadPart;
    private sealed class ExampleFields : Says<PaperField>, IPaperFields;
    private sealed class ExampleCopied : Says<CopiedSetup>, ICopiedSetup;

    private static void ShouldGoByModule<TPlace, TAnnouncer>() where TPlace : class where TAnnouncer : class, TPlace
    {
        New.AddAnnouncer<TPlace, TAnnouncer>("examples").AddAnnouncer<TPlace, TAnnouncer>("others").ShouldNotBeEmpty(typeof(TPlace).Name);
        Should.Throw<InvalidOperationException>(() => New.AddAnnouncer<TPlace, TAnnouncer>(Part.Services), typeof(TPlace).Name)
            .Message.ShouldContain(typeof(TAnnouncer).Name);
    }

    [Fact]
    [Trait("Case", "PLACE-038")]
    public void Only_the_setup_pages_two_places_go_by_its_lines_the_others_by_the_module()
    {
        ShouldGoByModule<IOpenWork, ExampleLeftOpen>();
        ShouldGoByModule<IDownloadPart, ExampleDownload>();
        ShouldGoByModule<IPaperFields, ExampleFields>();
        ShouldGoByModule<IWorthALook, ExampleLook>();
        ShouldGoByModule<ICopiedSetup, ExampleCopied>();
        ShouldGoByModule<IUsedIn, ExampleUses>();

        Should.Throw<InvalidOperationException>(() => New.AddAnnouncer<ISetupLine, ExampleForms>("examples", Seen)).Message.ShouldContain(nameof(ExampleForms));
        Should.Throw<InvalidOperationException>(() => New.AddAnnouncer<ISetupLeft, LeftInForms>("examples")).Message.ShouldContain(nameof(LeftInForms));
    }

    [Fact]
    [Trait("Case", "PLACE-034")]
    public void Two_at_one_line_throw_and_both_are_named()
    {
        var services = New.AddAnnouncer<ISetupLine, ExampleForms>(Part.Forms, Seen);

        var message = Should.Throw<InvalidOperationException>(() => services.AddAnnouncer<ISetupLine, OtherForms>(Part.Forms, Seen)).Message;
        foreach (var name in new[] { nameof(ExampleForms), nameof(OtherForms) }) message.ShouldContain(name);
        Should.Throw<InvalidOperationException>(() => services.AddAnnouncer<ISetupLine, ExampleForms>(Part.Forms, Seen), "the same one twice");
        // A module's line, and what it says at another place
        services.AddAnnouncer<ISetupLeft, LeftInForms>(Part.Forms);

        var uses = New.AddAnnouncer<IUsedIn, ExampleUses>("examples");
        Should.Throw<InvalidOperationException>(() => uses.AddAnnouncer<IUsedIn, ExampleUses>("examples"));
    }

    [Fact]
    [Trait("Case", "PLACE-034")]
    public async Task One_registered_past_the_setup_is_logged_and_the_others_answer()
    {
        var logs = new KeptLogs();
        var clinic = new ClinicInMemory
        {
            Modules = services =>
            {
                services.AddSingleton<ILoggerProvider>(logs);
                services.AddAnnouncer<ISetupLine, OtherForms>(Part.Forms, Seen).AddScoped<ISetupLine, ExampleForms>();
            },
        };

        var lines = await clinic.AskAsync<IPlaceReader, IReadOnlyList<Announced<SetupLineState>>>(reader => reader.ReadAsync<ISetupLine, NoQuestion, SetupLineState>(NoQuestion.Value));

        var one = lines.ShouldHaveSingleItem();
        (one.Line, one.Failed).ShouldBe((Part.Forms, false));
        logs.Errors.ShouldContain(message => message.Contains(nameof(ISetupLine)));
    }

    [Theory]
    [Trait("Case", "PLACE-040")]
    [InlineData(false)]
    [InlineData(true)]
    public void One_registered_past_the_setup_keeps_the_application_from_starting(bool withALine)
    {
        var services = New;
        if (withALine) services.AddKeyedScoped<ISetupLine, ExampleForms>(Part.Forms);
        else services.AddScoped<ISetupLine, ExampleForms>();

        Should.Throw<InvalidOperationException>(() => services.AddApplication(new ConfigurationBuilder().Build())).Message.ShouldContain(nameof(ISetupLine));
    }

    [Fact]
    [Trait("Case", "PLACE-074")]
    public void A_line_registered_without_who_sees_it_keeps_the_application_from_starting_and_its_module_is_named()
    {
        Should.Throw<InvalidOperationException>(() => New.AddAnnouncer<ISetupLine, ExampleForms>(Part.Forms)).Message.ShouldContain(nameof(ExampleForms));
        Should.Throw<InvalidOperationException>(() => New.AddAnnouncer<ISetupLine, ExampleForms>(Part.Forms, new Act { Feature = Feature.Base, Part = Part.Setup }),
            "an act that says everything but who").Message.ShouldContain(nameof(ExampleForms));

        New.AddAnnouncer<ISetupLine, ExampleForms>(Part.Forms, Seen).ShouldNotBeEmpty();
        New.AddAnnouncer<ISetupLeft, LeftInForms>(Part.Forms).ShouldNotBeEmpty("a place that everyone who reads it sees");
    }

    public static TheoryData<string> HalfSaid => HalfSaidActs.Names;

    [Theory]
    [Trait("Case", "PLACE-075")]
    [MemberData(nameof(HalfSaid))]
    public void A_line_that_says_by_half_who_sees_it_keeps_the_application_from_starting_and_the_line_and_the_gap_are_named(string half)
    {
        static void Start(Act seenBy) => New.AddAnnouncer<ISetupLine, ExampleForms>(Part.Forms, seenBy).AddApplication(new ConfigurationBuilder().Build());
        var (act, gap) = HalfSaidActs.Of(half);

        Should.NotThrow(() => Start(HalfSaidActs.Whole));
        var message = Should.Throw<InvalidOperationException>(() => Start(act)).Message;
        message.ShouldContain(nameof(Part.Forms));
        message.ShouldMatch($"(?i){gap}");
    }
}
