using ClinicHub.Application;
using ClinicHub.Application.Common.Access;
using ClinicHub.Application.Features.Foundation.Contract;
using ClinicHub.Application.Features.Foundation.Places;
using ClinicHub.UnitTests.Architecture;
using ClinicHub.UnitTests.TestSupport;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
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
        Should.Throw<InvalidOperationException>(() => New.AddAnnouncer<ISetupLine, ExampleForms>(line)).Message.ShouldContain(nameof(ExampleForms));

    [Fact]
    [Trait("Case", "PLACE-010")]
    public void The_first_and_the_last_line_of_the_page_are_taken() =>
        New.AddAnnouncer<ISetupLine, ExampleForms>(Part.Staff).AddAnnouncer<ISetupLine, OtherForms>(Part.MoreFeatures).ShouldNotBeEmpty();

    [Fact]
    [Trait("Case", "PLACE-034")]
    public void Two_at_one_line_throw_and_both_are_named()
    {
        var services = New.AddAnnouncer<ISetupLine, ExampleForms>(Part.Forms);

        var message = Should.Throw<InvalidOperationException>(() => services.AddAnnouncer<ISetupLine, OtherForms>(Part.Forms)).Message;
        foreach (var name in new[] { nameof(ExampleForms), nameof(OtherForms) }) message.ShouldContain(name);
        Should.Throw<InvalidOperationException>(() => services.AddAnnouncer<ISetupLine, ExampleForms>(Part.Forms), "the same one twice");
        // A module's line, and what it says at another place
        services.AddAnnouncer<ISetupLeft, LeftInForms>(Part.Forms);

        var uses = New.AddAnnouncer<IUsedIn, ExampleUses>("examples");
        Should.Throw<InvalidOperationException>(() => uses.AddAnnouncer<IUsedIn, ExampleUses>("examples"));
    }

    [Fact]
    [Trait("Case", "PLACE-034")]
    public async Task One_registered_past_the_setup_is_not_silently_missing()
    {
        var clinic = new ClinicInMemory { Modules = services => services.AddScoped<ISetupLine, ExampleForms>() };

        (await Should.ThrowAsync<InvalidOperationException>(() => clinic.AskAsync<IPlaceReader, IReadOnlyList<Announced<SetupLineState>>>(
            reader => reader.ReadAsync<ISetupLine, NoQuestion, SetupLineState>(NoQuestion.Value)))).Message.ShouldContain(nameof(ISetupLine));
    }
}
