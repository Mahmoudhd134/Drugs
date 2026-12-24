using System.Net;
using System.Text.Json.Nodes;
using ClinicHub.Application.Common.Abstractions;
using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Foundation.Contract;
using ClinicHub.IntegrationTests.Foundation.TestHost;
using ClinicHub.IntegrationTests.Harness.Assertions;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Shouldly;

namespace ClinicHub.IntegrationTests.Foundation;

/// <summary><see cref="IVersions"/>: drafts, published numbers and two people on one thing (foundation tech § Mechanisms).</summary>
[Collection(FoundationCollection.Name)]
[Trait("Area", "access")]
public class VersionsTests(FoundationAppFixture app) : FoundationTest(app)
{
    private static readonly Subject Form = new("examples", "form:1");

    private static string Content(string title) => $$"""{"title": "{{title}}", "fields": [1, 2]}""";

    /// <summary>The same JSON: how it is spaced and ordered is the database's.</summary>
    private static void ShouldRead(string content, string title) =>
        JsonNode.DeepEquals(JsonNode.Parse(content), JsonNode.Parse(Content(title))).ShouldBeTrue($"{content} instead of {title}");

    private Task<Result<T>> AskAsync<T>(Caller caller, Func<IVersions, Task<Result<T>>> ask) => Host.AsAsync(caller, ask);

    /// <param name="seen">The draft's time this person knew; null = there was none.</param>
    /// <param name="published">The newest number they knew; null = nothing was published.</param>
    private Task<Result<Draft>> SaveAsync(Caller caller, string title, DateTime? seen, Subject thing = null, int? published = null) =>
        AskAsync(caller, x => x.SaveDraftAsync(thing ?? Form, Content(title), new SeenVersion(seen, published)));

    private async Task<Draft> DraftAsync(Caller caller) => (await AskAsync(caller, x => x.GetDraftAsync(Form))).ShouldSucceed();

    private async Task<PublishedVersion> PublishedAsync(Caller caller, int? number = null) =>
        (await AskAsync(caller, x => x.GetPublishedAsync(Form, number))).ShouldSucceed();

    private async Task<int> PublishAsync(Caller caller, string title)
    {
        Clock.Advance(TimeSpan.FromMinutes(1));
        var saved = (await SaveAsync(caller, title, (await DraftAsync(caller))?.ChangedAt, published: (await PublishedAsync(caller))?.Number)).ShouldSucceed();
        return (await PublishAsync(caller, saved)).ShouldSucceed();
    }

    /// <param name="seen">The draft this person had open; null = they saw none.</param>
    private Task<Result<int>> PublishAsync(Caller caller, Draft seen, Subject thing = null) =>
        AskAsync(caller, x => x.PublishAsync(thing ?? Form, new SeenVersion(seen?.ChangedAt, null)));

    [Fact]
    [Trait("Case", "ANS-017")]
    public async Task The_second_of_two_people_on_one_thing_is_refused_and_the_firsts_text_stays()
    {
        var trial = await Data.Clinic().Trial();
        var (amal, badr) = (Caller.Of(trial.Owner), Caller.Of(await Data.Staff(trial).WithRole("Owner")));
        (await SaveAsync(amal, "as it was", null)).ShouldSucceed();
        var (seenByAmal, seenByBadr) = (await DraftAsync(amal), await DraftAsync(badr));

        Clock.Advance(TimeSpan.FromMinutes(1));
        (await SaveAsync(amal, "Amal's", seenByAmal.ChangedAt)).ShouldSucceed();
        Clock.Advance(TimeSpan.FromMinutes(1));
        (await SaveAsync(badr, "Badr's", seenByBadr.ChangedAt)).ShouldBeRefused(HttpStatusCode.Conflict, "changedByOther");
        // Who knows of no draft at all has seen less still
        (await SaveAsync(badr, "Badr's", null)).ShouldBeRefused(HttpStatusCode.Conflict, "changedByOther");

        var now = await DraftAsync(badr);
        ShouldRead(now.Content, "Amal's");
        (await SaveAsync(badr, "Badr's, after reading", now.ChangedAt)).ShouldSucceed();
    }

    [Fact]
    [Trait("Case", "ANS-017")]
    public async Task One_person_goes_on_saving_with_the_time_each_save_answered()
    {
        var owner = Caller.Of((await Data.Clinic().Trial()).Owner);
        // A time finer than the database keeps
        Clock.Advance(TimeSpan.FromTicks(1_234_567));

        var first = (await SaveAsync(owner, "one", null)).ShouldSucceed();
        Clock.Advance(TimeSpan.FromSeconds(1));
        (await SaveAsync(owner, "two", first.ChangedAt)).ShouldSucceed();

        ShouldRead((await DraftAsync(owner)).Content, "two");
    }

    [Fact]
    [Trait("Case", "ANS-017")]
    public async Task Each_save_has_a_later_time_than_the_one_before_even_when_the_clock_stands_still()
    {
        var owner = Caller.Of((await Data.Clinic().Trial()).Owner);

        var first = (await SaveAsync(owner, "one", null)).ShouldSucceed();
        var second = (await SaveAsync(owner, "two", first.ChangedAt)).ShouldSucceed();

        second.ChangedAt.ShouldBeGreaterThan(first.ChangedAt);
        (await SaveAsync(owner, "two, by who saw only the first", first.ChangedAt)).ShouldBeRefused(HttpStatusCode.Conflict, "changedByOther");
    }

    [Fact]
    [Trait("Case", "ANS-028")]
    public async Task A_first_save_is_refused_when_something_was_published_since_it_was_read()
    {
        var owner = Caller.Of((await Data.Clinic().Trial()).Owner);
        (await SaveAsync(owner, "one", null, published: 1)).ShouldBeRefused(HttpStatusCode.Conflict, "changedByOther");
        (await PublishAsync(owner, "one")).ShouldBe(1);
        (await SaveAsync(owner, "by who saw nothing published", null)).ShouldBeRefused(HttpStatusCode.Conflict, "changedByOther");
        (await PublishAsync(owner, "two")).ShouldBe(2);

        foreach (int? older in new int?[] { null, 1 })
            (await SaveAsync(owner, "by who saw an older one", null, published: older)).ShouldBeRefused(HttpStatusCode.Conflict, "changedByOther");
        (await DraftAsync(owner)).ShouldBeNull();
        (await SaveAsync(owner, "by who saw the newest", null, published: 2)).ShouldSucceed();
    }

    [Fact]
    [Trait("Case", "ANS-028")]
    public async Task A_save_on_a_draft_that_was_published_since_is_refused()
    {
        var owner = Caller.Of((await Data.Clinic().Trial()).Owner);
        var seen = (await SaveAsync(owner, "one", null)).ShouldSucceed();
        (await PublishAsync(owner, seen)).ShouldSucceed();

        (await SaveAsync(owner, "one, changed", seen.ChangedAt)).ShouldBeRefused(HttpStatusCode.Conflict, "changedByOther");
        ShouldRead((await PublishedAsync(owner)).Content, "one");
    }

    [Fact]
    [Trait("Case", "ANS-029")]
    public async Task Of_two_first_drafts_at_the_same_moment_one_stays_and_the_others_own_work_goes_on()
    {
        var trial = await Data.Clinic().Trial();
        var people = new[] { ("Amal's", Caller.Of(trial.Owner)), ("Badr's", Caller.Of(await Data.Staff(trial).WithRole("Owner"))) };

        // Each in a transaction that writes something of its own after the answer
        var results = await Host.AtTheSameMomentAsync(people.Select(person => (Func<Task<Result<Draft>>>)(() => Host.AsAsync(person.Item2, async services =>
        {
            var (db, clock) = (services.GetRequiredService<IAppDbContext>(), services.GetRequiredService<TimeProvider>());
            return await services.GetRequiredService<ITransactionRunner>().RunAsync(async cancel =>
            {
                var saved = await services.GetRequiredService<IVersions>().SaveDraftAsync(Form, Content(person.Item1), new SeenVersion(null, null), cancel);
                db.FoundationEntries.Add(ExampleModules.Row(person.Item1, clock));
                await db.SaveChangesAsync(cancel);
                return saved;
            }, _ => true);
        }))));

        var first = results.ToList().FindIndex(r => r.IsSuccess);
        results[1 - first].ShouldBeRefused(HttpStatusCode.Conflict, "changedByOther");
        ShouldRead((await DraftAsync(people[0].Item2)).Content, people[first].Item1);
        (await Host.EntriesAsync(trial.Id)).Where(e => e.Kind == ExampleModules.Kind).Select(e => e.Subject).ShouldBe(["Amal's", "Badr's"], ignoreOrder: true);
    }

    [Fact]
    [Trait("Case", "ANS-031")]
    public async Task Of_two_who_change_one_draft_at_the_same_moment_one_stays_and_the_other_is_refused()
    {
        var trial = await Data.Clinic().Trial();
        var people = new[] { ("Amal's", Caller.Of(trial.Owner)), ("Badr's", Caller.Of(await Data.Staff(trial).WithRole("Owner"))) };
        var seen = (await SaveAsync(people[0].Item2, "as it was", null)).ShouldSucceed();
        Clock.Advance(TimeSpan.FromMinutes(1));

        var results = await Host.AtTheSameMomentAsync(people.Select(person => (Func<Task<Result<Draft>>>)(() => SaveAsync(person.Item2, person.Item1, seen.ChangedAt))));

        var first = results.ToList().FindIndex(r => r.IsSuccess);
        first.ShouldNotBe(-1, "one of them is saved");
        results[1 - first].ShouldBeRefused(HttpStatusCode.Conflict, "changedByOther");
        ShouldRead((await DraftAsync(people[0].Item2)).Content, people[first].Item1);
    }

    [Fact]
    [Trait("Case", "ANS-018")]
    public async Task The_content_reads_back_letter_for_letter()
    {
        const string content = """{"b":  1, "a": "«٣ مرات»", "b2": 1.50}""";
        var owner = Caller.Of((await Data.Clinic().Trial()).Owner);

        var saved = (await AskAsync(owner, x => x.SaveDraftAsync(Form, content, new SeenVersion(null, null)))).ShouldSucceed();
        (await DraftAsync(owner)).Content.ShouldBe(content);
        (await PublishAsync(owner, saved)).ShouldSucceed();
        (await PublishedAsync(owner)).Content.ShouldBe(content);
    }

    [Fact]
    [Trait("Case", "ANS-018")]
    public async Task Publishing_gives_rising_numbers_an_earlier_one_reads_the_same_and_a_draft_is_never_the_published_one()
    {
        var owner = Caller.Of((await Data.Clinic().Trial()).Owner);

        (await PublishAsync(owner, "one")).ShouldBe(1);
        var first = await PublishedAsync(owner, 1);
        (await PublishAsync(owner, "two")).ShouldBe(2);
        Clock.Advance(TimeSpan.FromMinutes(1));
        (await SaveAsync(owner, "three, a draft", null, published: 2)).ShouldSucceed();

        ShouldRead(first.Content, "one");
        (await PublishedAsync(owner, 1)).ShouldBe(first);
        var newest = await PublishedAsync(owner);
        newest.Number.ShouldBe(2);
        ShouldRead(newest.Content, "two");
        (await PublishedAsync(owner, 3)).ShouldBeNull();
        ShouldRead((await DraftAsync(owner)).Content, "three, a draft");
    }

    [Fact]
    [Trait("Case", "ANS-018")]
    public async Task Each_thing_has_its_own_numbers()
    {
        var owner = Caller.Of((await Data.Clinic().Trial()).Owner);
        (await PublishAsync(owner, "one")).ShouldBe(1);

        // Another id of the module, and the same id of another module
        foreach (var thing in new[] { Form with { Id = "form:2" }, Form with { Module = "printouts" } })
        {
            var saved = (await SaveAsync(owner, "other", null, thing)).ShouldSucceed();
            (await PublishAsync(owner, saved, thing)).ShouldSucceed().ShouldBe(1);
        }
    }

    [Fact]
    [Trait("Case", "ANS-026")]
    public async Task Publishing_without_a_draft_is_refused_as_changed_by_other_also_right_after_a_publish()
    {
        var owner = Caller.Of((await Data.Clinic().Trial()).Owner);

        (await PublishAsync(owner, seen: null)).ShouldBeRefused(HttpStatusCode.Conflict, "changedByOther");
        var saved = (await SaveAsync(owner, "one", null)).ShouldSucceed();
        (await PublishAsync(owner, saved)).ShouldSucceed().ShouldBe(1);
        foreach (var seen in new[] { saved, null })
            (await PublishAsync(owner, seen)).ShouldBeRefused(HttpStatusCode.Conflict, "changedByOther");

        (await PublishedAsync(owner)).Number.ShouldBe(1);
        (await PublishedAsync(owner, 2)).ShouldBeNull();
    }

    [Fact]
    [Trait("Case", "ANS-027")]
    public async Task Of_two_who_publish_one_draft_at_the_same_moment_one_gets_the_number_and_the_other_is_refused()
    {
        var trial = await Data.Clinic().Trial();
        Caller[] both = [Caller.Of(trial.Owner), Caller.Of(await Data.Staff(trial).WithRole("Owner"))];
        var seen = (await SaveAsync(both[0], "one", null)).ShouldSucceed();

        var results = await Host.AtTheSameMomentAsync(both.Select(caller => (Func<Task<Result<int>>>)(() => PublishAsync(caller, seen))));

        results.Single(r => r.IsSuccess).Data.ShouldBe(1);
        results.Single(r => !r.IsSuccess).ShouldBeRefused(HttpStatusCode.Conflict, "changedByOther");
        ShouldRead((await PublishedAsync(both[0])).Content, "one");
        (await PublishedAsync(both[0], 2)).ShouldBeNull("one draft is one version");
        (await DraftAsync(both[0])).ShouldBeNull();
    }

    [Fact]
    [Trait("Case", "ANS-032")]
    public async Task Nobody_publishes_a_draft_they_did_not_see()
    {
        var trial = await Data.Clinic().Trial();
        var (amal, badr) = (Caller.Of(trial.Owner), Caller.Of(await Data.Staff(trial).WithRole("Owner")));
        var seenByAmal = (await SaveAsync(amal, "Amal's", null)).ShouldSucceed();
        // At the same clock reading too: the draft's time tells the two apart
        var halfDone = (await SaveAsync(badr, "Badr's, half done", seenByAmal.ChangedAt)).ShouldSucceed();

        foreach (var seen in new[] { seenByAmal, null })
            (await PublishAsync(amal, seen)).ShouldBeRefused(HttpStatusCode.Conflict, "changedByOther");
        (await PublishedAsync(amal)).ShouldBeNull();
        (await DraftAsync(amal)).ShouldBe(halfDone);

        (await PublishAsync(amal, await DraftAsync(amal))).ShouldSucceed().ShouldBe(1);
        ShouldRead((await PublishedAsync(amal)).Content, "Badr's, half done");
    }

    [Fact]
    [Trait("Case", "ANS-033")]
    public async Task Of_a_publish_and_a_save_at_the_same_moment_one_is_refused_and_what_goes_out_was_seen()
    {
        var trial = await Data.Clinic().Trial();
        var (amal, badr) = (Caller.Of(trial.Owner), Caller.Of(await Data.Staff(trial).WithRole("Owner")));
        var seen = (await SaveAsync(amal, "as both saw it", null)).ShouldSucceed();
        Clock.Advance(TimeSpan.FromMinutes(1));

        var results = await Host.AtTheSameMomentAsync<Result>([async () => await PublishAsync(amal, seen), async () => await SaveAsync(badr, "Badr's", seen.ChangedAt)]);

        results.Single(r => !r.IsSuccess).ShouldBeRefused(HttpStatusCode.Conflict, "changedByOther");
        var (published, draft) = (await PublishedAsync(amal), await DraftAsync(amal));
        if (results[0].IsSuccess)
        {
            ShouldRead(published.Content, "as both saw it");
            draft.ShouldBeNull();
        }
        else
        {
            published.ShouldBeNull();
            ShouldRead(draft.Content, "Badr's");
        }
    }

    [Fact]
    [Trait("Case", "ANS-019")]
    public async Task Asked_for_the_newest_version_of_a_thing_never_published_the_answer_is_none()
    {
        var owner = Caller.Of((await Data.Clinic().Trial()).Owner);
        (await PublishedAsync(owner)).ShouldBeNull();

        (await SaveAsync(owner, "a draft", null)).ShouldSucceed();
        (await PublishedAsync(owner)).ShouldBeNull();
    }

    [Fact]
    [Trait("Case", "ANS-013")]
    public async Task One_clinic_reads_no_draft_and_no_version_of_another_and_counts_its_own()
    {
        var (first, second) = (Caller.Of((await Data.Clinic().Trial()).Owner), Caller.Of((await Data.Clinic().Trial()).Owner));
        (await PublishAsync(first, "one")).ShouldBe(1);
        (await SaveAsync(first, "a draft", null, published: 1)).ShouldSucceed();

        (await DraftAsync(second)).ShouldBeNull();
        (await PublishedAsync(second)).ShouldBeNull();
        (await PublishedAsync(second, 1)).ShouldBeNull();
        (await PublishAsync(second, "the second's own")).ShouldBe(1);
        ShouldRead((await PublishedAsync(first)).Content, "one");
        ShouldRead((await DraftAsync(first)).Content, "a draft");
    }
}
