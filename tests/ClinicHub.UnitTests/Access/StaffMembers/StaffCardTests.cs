using ClinicHub.Application;
using ClinicHub.Application.Common.Access;
using ClinicHub.Application.Features.Access.Contract;
using ClinicHub.Application.Features.Foundation.Contract;
using ClinicHub.Application.Features.Foundation.Places;
using ClinicHub.UnitTests.TestSupport;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Shouldly;

namespace ClinicHub.UnitTests.Access.StaffMembers;

/// <summary>What the modules add to a staff member's card (<see cref="IStaffCard"/>).</summary>
[Trait("Area", "access")]
public class StaffCardTests
{
    private static readonly Act Seen = new() { Who = new ActWho.EveryStaffMember(), Feature = Feature.Base, Part = Part.Staff };

    private abstract class Card(params StaffCardItem[] says) : IStaffCard
    {
        public Task<IReadOnlyList<StaffCardItem>> AnnounceAsync(StaffCardOf question, CancellationToken cancellationToken) => Task.FromResult<IReadOnlyList<StaffCardItem>>(says);
    }

    private sealed class ExampleHours() : Card(new StaffCardItem(new Sentence("exampleHours.open"), "example-hours", new Sentence("exampleHours.none")));
    private sealed class ExampleHistory() : Card(new StaffCardItem(new Sentence("exampleHistory.open"), "example-history"));
    private sealed class WithoutName() : Card(new StaffCardItem(null, "example-nameless"));
    private sealed class WithBlankName() : Card(new StaffCardItem(new Sentence(" "), "example-nameless"));

    private sealed class ExampleTraining : IStaffCard
    {
        public Task<IReadOnlyList<StaffCardItem>> AnnounceAsync(StaffCardOf question, CancellationToken cancellationToken) =>
            throw new InvalidOperationException("The example can't say its state.");
    }

    private static readonly Action<IServiceCollection> Hours = s => s.AddAnnouncer<IStaffCard, ExampleHours>("booking", Seen);
    private static readonly Action<IServiceCollection> History = s => s.AddAnnouncer<IStaffCard, ExampleHistory>("access", Seen);
    private static readonly Action<IServiceCollection> Training = s => s.AddAnnouncer<IStaffCard, ExampleTraining>("platform", Seen);

    private static async Task<IEnumerable<string>> ReadAsync(params Action<IServiceCollection>[] modules)
    {
        var clinic = new ClinicInMemory { Modules = services => { foreach (var add in modules) add(services); } };
        var card = await clinic.AskAsync<IPlaceReader, IReadOnlyList<AnnouncedByModule<StaffCardItem>>>(reader =>
            reader.ReadByModuleAsync<IStaffCard, StaffCardOf, StaffCardItem>(new StaffCardOf(3)));
        return card.Select(entry => $"{entry.Module}: {(entry.Failed ? "failed" : string.Join(", ", entry.Answers.Select(item => item.Name?.Key ?? "no name")))}");
    }

    [Fact]
    [Trait("Case", "STF-009")]
    public async Task The_buttons_come_in_a_fixed_order_and_one_that_fails_leaves_the_others()
    {
        string[] expected = ["access: exampleHistory.open", "booking: exampleHours.open", "platform: failed"];

        (await ReadAsync(Hours, Training, History)).ShouldBe(expected);
        (await ReadAsync(History, Training, Hours)).ShouldBe(expected);
    }

    [Fact]
    [Trait("Case", "STF-009")]
    public async Task A_button_without_a_name_is_refused_at_its_module_and_the_others_stay()
    {
        string[] expected = ["booking: exampleHours.open", "payments: failed"];

        (await ReadAsync(s => s.AddAnnouncer<IStaffCard, WithoutName>("payments", Seen), Hours)).ShouldBe(expected);
        (await ReadAsync(s => s.AddAnnouncer<IStaffCard, WithBlankName>("payments", Seen), Hours)).ShouldBe(expected);
    }

    [Fact]
    [Trait("Case", "STF-009")]
    public void A_button_that_does_not_say_who_sees_it_is_refused_and_the_module_is_named()
    {
        foreach (var seenBy in new[] { null, new Act { Feature = Feature.Base, Part = Part.Staff } })
            Should.Throw<InvalidOperationException>(() => new ServiceCollection().AddAnnouncer<IStaffCard, ExampleHours>("booking", seenBy)).Message.ShouldContain("booking");
        Should.NotThrow(() => new ServiceCollection().AddAnnouncer<IStaffCard, ExampleHours>("booking", Seen));
    }

    public static TheoryData<string> HalfSaid => HalfSaidActs.Names;

    [Theory]
    [Trait("Case", "PLACE-075")]
    [MemberData(nameof(HalfSaid))]
    public void A_button_that_says_by_half_who_sees_it_keeps_the_application_from_starting_and_the_module_and_the_gap_are_named(string half)
    {
        static void Start(Act seenBy) =>
            new ServiceCollection().AddAnnouncer<IStaffCard, ExampleHours>("booking", seenBy).AddApplication(new ConfigurationBuilder().Build());
        var (act, gap) = HalfSaidActs.Of(half);

        Should.NotThrow(() => Start(HalfSaidActs.Whole));
        var message = Should.Throw<InvalidOperationException>(() => Start(act)).Message;
        message.ShouldContain("booking");
        message.ShouldMatch($"(?i){gap}");
    }
}
