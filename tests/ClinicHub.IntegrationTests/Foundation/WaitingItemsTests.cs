using ClinicHub.Application.Common.Access;
using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Foundation.Contract;
using ClinicHub.Domain.Foundation;
using ClinicHub.IntegrationTests.Foundation.TestHost;
using ClinicHub.IntegrationTests.Harness.Assertions;
using Shouldly;

namespace ClinicHub.IntegrationTests.Foundation;

/// <summary><see cref="IWaitingForYou"/> (foundation tech § Mechanisms): one open item for a subject, whoever adds it and when.</summary>
[Collection(FoundationCollection.Name)]
[Trait("Area", "access")]
public class WaitingItemsTests(FoundationAppFixture app) : FoundationTest(app)
{
    private static WaitingItem Item(string opens = "setup/services") => ExampleChangePriceHandler.Waiting("service:8") with { Opens = opens };

    private Task<Result> AddAsync(Caller caller, WaitingItem item) => Host.AsAsync<IWaitingForYou, Result>(caller, waiting => waiting.AddAsync(item));

    private async Task<List<FoundationEntry>> OpenAsync(int clinicId) =>
        (await Host.EntriesAsync(clinicId)).Where(e => e.Kind == FoundationEntryKind.Waiting).ToList();

    [Theory]
    [Trait("Case", "ANS-034")]
    [Trait("Case", "ANS-035")]
    [InlineData(false)]
    [InlineData(true)]
    public async Task Added_by_two_at_the_same_moment_it_waits_once_and_both_succeed(bool oneWaitsAlready)
    {
        var trial = await Data.Clinic().Trial();
        var (amal, badr) = (Caller.Of(trial.Owner), Caller.Of(await Data.Staff(trial).WithRole("Owner")));
        if (oneWaitsAlready) (await AddAsync(amal, Item("setup/first"))).ShouldSucceed();

        var results = await Host.AtTheSameMomentAsync<Result>([() => AddAsync(amal, Item("setup/of-amal")), () => AddAsync(badr, Item("setup/of-badr"))]);

        foreach (var result in results) result.ShouldSucceed();
        var open = (await OpenAsync(trial.Id)).ShouldHaveSingleItem();
        new[] { "setup/of-amal", "setup/of-badr" }.Count(open.Data.Contains).ShouldBe(1, open.Data);
    }

    [Fact]
    [Trait("Case", "ANS-051")]
    public async Task Put_again_by_someone_else_a_waiting_item_is_theirs_with_their_time()
    {
        var trial = await Data.Clinic().Trial();
        var badr = await Data.Staff(trial).WithRole("Owner");
        (await AddAsync(Caller.Of(trial.Owner), Item())).ShouldSucceed();
        var before = (await OpenAsync(trial.Id)).ShouldHaveSingleItem();
        before.StaffId.ShouldBe(trial.Owner.Id);
        App.Factory.Clock.Advance(TimeSpan.FromMinutes(3));

        (await AddAsync(Caller.Of(badr), Item())).ShouldSucceed();

        var after = (await OpenAsync(trial.Id)).ShouldHaveSingleItem();
        after.StaffId.ShouldBe(badr.Id);
        (after.At - before.At).ShouldBeGreaterThanOrEqualTo(TimeSpan.FromMinutes(3));
    }

    [Fact]
    [Trait("Case", "ANS-036")]
    public async Task Two_modules_with_the_same_id_have_an_item_each()
    {
        var trial = await Data.Clinic().Trial();
        var owner = Caller.Of(trial.Owner);
        var other = Item() with { Subject = new Subject("printouts", "service:8") };
        foreach (var item in new[] { Item(), other }) (await AddAsync(owner, item)).ShouldSucceed();
        (await OpenAsync(trial.Id)).Count.ShouldBe(2);

        (await Host.AsAsync<IWaitingForYou, Result>(owner, waiting => waiting.SettleAsync(Item().Subject))).ShouldSucceed();

        (await OpenAsync(trial.Id)).ShouldHaveSingleItem().Subject.ShouldBe("printouts:service:8");
    }

    [Fact]
    [Trait("Case", "ANS-043")]
    public async Task An_item_for_a_key_nobody_registered_or_for_nobody_throws_and_is_not_saved()
    {
        var trial = await Data.Clinic().Trial();
        var owner = Caller.Of(trial.Owner);

        foreach (var item in new[] { Item() with { Permission = "clinic.servicePrice" }, Item() with { StaffIds = [trial.Owner.Id], Permission = null, InsteadPermission = "clinic.servicePrice" } })
            (await Should.ThrowAsync<Exception>(() => AddAsync(owner, item))).Message.ShouldContain("clinic.servicePrice");
        foreach (var nobody in new[] { [], (IReadOnlyList<int>)null })
            await Should.ThrowAsync<Exception>(() => AddAsync(owner, Item() with { Permission = null, StaffIds = nobody }));
        (await Host.EntriesAsync(trial.Id)).ShouldBeEmpty();

        (await AddAsync(owner, Item() with { Permission = null, StaffIds = [trial.Owner.Id], InsteadPermission = Permissions.Clinic.ServicePrices })).ShouldSucceed();
    }

    [Fact]
    [Trait("Case", "ANS-047")]
    public async Task An_item_for_information_only_is_kept_as_such()
    {
        var trial = await Data.Clinic().Trial();
        (await AddAsync(Caller.Of(trial.Owner), Item())).ShouldSucceed();
        var toDo = (await OpenAsync(trial.Id)).Single().Data;

        (await AddAsync(Caller.Of(trial.Owner), Item() with { IsForInformation = true })).ShouldSucceed();

        (await OpenAsync(trial.Id)).Single().Data.ShouldNotBe(toDo);
    }

    public static TheoryData<string, string> NoSubjects => new()
    {
        { "", "service:8" }, { " ", "service:8" }, { "exam:ples", "service:8" }, { new string('m', 51), "service:8" },
        { "examples", "" }, { "examples", " " }, { "examples", new string('i', 150) },
    };

    [Theory]
    [Trait("Case", "ANS-049")]
    [MemberData(nameof(NoSubjects))]
    public async Task A_subject_without_a_module_or_an_id_or_too_long_throws(string module, string id)
    {
        var trial = await Data.Clinic().Trial();

        await Should.ThrowAsync<Exception>(() => AddAsync(Caller.Of(trial.Owner), Item() with { Subject = new Subject(module, id) }));

        (await Host.EntriesAsync(trial.Id)).ShouldBeEmpty();
    }

    [Theory]
    [Trait("Case", "ANS-052")]
    [MemberData(nameof(NoSubjects))]
    public async Task A_change_of_the_settings_about_no_proper_subject_throws(string module, string id)
    {
        var trial = await Data.Clinic().Trial();
        var change = new SettingChange(Application.Common.Access.Part.Services, new Subject(module, id), new Sentence("example.priceChanged"), [new ChangedValue(null, "300", "350")]);

        await Should.ThrowAsync<Exception>(() => Host.AsAsync<IChangeLog, Result>(Caller.Of(trial.Owner), changes => changes.AddAsync(change)));

        (await Host.EntriesAsync(trial.Id)).ShouldBeEmpty();
    }

    [Fact]
    [Trait("Case", "ANS-052")]
    public async Task The_same_id_of_two_modules_is_two_things_in_the_history_of_changes()
    {
        var trial = await Data.Clinic().Trial();
        foreach (var module in new[] { "examples", "printouts" })
            (await Host.AsAsync<IChangeLog, Result>(Caller.Of(trial.Owner), changes => changes.AddAsync(
                new SettingChange(Application.Common.Access.Part.Services, new Subject(module, "service:8"), new Sentence("example.priceChanged"), [new ChangedValue(null, "300", "350")])))).ShouldSucceed();

        (await Host.EntriesAsync(trial.Id)).Select(e => e.Subject).ShouldBe(["examples:service:8", "printouts:service:8"]);
    }

    [Fact]
    [Trait("Case", "ANS-053")]
    public async Task An_access_line_names_what_was_opened_by_a_value_of_the_code_alone()
    {
        PatientPart.Of(ExamplePart.Notes).Name.ShouldBe("ExamplePart.Notes");
        Should.Throw<ArgumentException>(() => PatientPart.Of((ExamplePart)99));
        typeof(PatientPart).GetConstructors().ShouldBeEmpty("nobody makes one of a text");

        var trial = await Data.Clinic().Trial();
        await Should.ThrowAsync<Exception>(() => Host.AsAsync<IAccessLog, Result>(Caller.Of(trial.Owner), log => log.AddAsync(new PatientAccess(7, null, PatientAccessKind.Opened))));
        (await Host.EntriesAsync(trial.Id)).ShouldBeEmpty();
        (await Host.AsAsync<IAccessLog, Result>(Caller.Of(trial.Owner), log => log.AddAsync(new PatientAccess(7, PatientPart.Of(ExamplePart.Notes), PatientAccessKind.Opened)))).ShouldSucceed();
        (await Host.EntriesAsync(trial.Id)).ShouldHaveSingleItem().Data.ShouldContain("ExamplePart.Notes");
    }

    [Fact]
    [Trait("Case", "ANS-049")]
    public async Task The_longest_module_and_id_are_taken()
    {
        var trial = await Data.Clinic().Trial();
        (await AddAsync(Caller.Of(trial.Owner), Item() with { Subject = new Subject(new string('m', 50), new string('i', 149)) })).ShouldSucceed();
        (await OpenAsync(trial.Id)).ShouldHaveSingleItem();
    }
}
