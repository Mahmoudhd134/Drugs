using System.Diagnostics;
using System.Net;
using System.Text.Json.Nodes;
using ClinicHub.Application.Common.Abstractions;
using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Foundation.Contract;
using ClinicHub.IntegrationTests.Foundation.TestHost;
using ClinicHub.IntegrationTests.Harness.Assertions;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Npgsql;
using Shouldly;

namespace ClinicHub.IntegrationTests.Foundation;

/// <summary><see cref="IVersions"/>: drafts, published numbers and two people on one thing (foundation tech § Mechanisms).</summary>
[Collection(FoundationCollection.Name)]
[Trait("Area", "access")]
public class VersionsTests(FoundationAppFixture app) : FoundationTest(app)
{
    private static readonly VersionedThing Form = new("exampleForm", "1");

    private static string Content(string title) => $$"""{"title": "{{title}}", "fields": [1, 2]}""";

    /// <summary>The same JSON: how it is spaced and ordered is the database's.</summary>
    private static void ShouldRead(string content, string title) =>
        JsonNode.DeepEquals(JsonNode.Parse(content), JsonNode.Parse(Content(title))).ShouldBeTrue($"{content} instead of {title}");

    private Task<Result<T>> AskAsync<T>(Caller caller, Func<IVersions, Task<Result<T>>> ask) => Host.AsAsync(caller, ask);

    /// <param name="seen">The draft's time this person knew; null = there was none.</param>
    /// <param name="published">The newest number they knew; null = nothing was published.</param>
    private Task<Result<Draft>> SaveAsync(Caller caller, string title, DateTime? seen, VersionedThing thing = null, int? published = null) =>
        AskAsync(caller, x => x.SaveDraftAsync(thing ?? Form, Content(title), new SeenVersion(seen, published)));

    private async Task<Draft> DraftAsync(Caller caller) => (await AskAsync(caller, x => x.GetDraftAsync(Form))).ShouldSucceed();

    private async Task<PublishedVersion> PublishedAsync(Caller caller, int? number = null) =>
        (await AskAsync(caller, x => x.GetPublishedAsync(Form, number))).ShouldSucceed();

    private async Task<int> PublishAsync(Caller caller, string title)
    {
        Clock.Advance(TimeSpan.FromMinutes(1));
        (await SaveAsync(caller, title, (await DraftAsync(caller))?.ChangedAt, published: (await PublishedAsync(caller))?.Number)).ShouldSucceed();
        return (await AskAsync(caller, x => x.PublishAsync(Form))).ShouldSucceed();
    }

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
        (await AskAsync(owner, x => x.PublishAsync(Form))).ShouldSucceed();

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
        var results = await AtTheSameMomentAsync(people.Select(person => (Func<Task<Result<Draft>>>)(() => Host.AsAsync(person.Item2, async services =>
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

        var results = await AtTheSameMomentAsync(people.Select(person => (Func<Task<Result<Draft>>>)(() => SaveAsync(person.Item2, person.Item1, seen.ChangedAt))));

        var first = results.ToList().FindIndex(r => r.IsSuccess);
        first.ShouldNotBe(-1, "one of them is saved");
        results[1 - first].ShouldBeRefused(HttpStatusCode.Conflict, "changedByOther");
        ShouldRead((await DraftAsync(people[0].Item2)).Content, people[first].Item1);
    }

    /// <summary>Each has read what it needs and stands before its first change; then the table is given free.</summary>
    private async Task<Result<T>[]> AtTheSameMomentAsync<T>(IEnumerable<Func<Task<Result<T>>>> calls)
    {
        Task<Result<T>>[] running;
        await using (var holder = new NpgsqlConnection(await App.QueryDbAsync(db => Task.FromResult(db.Database.GetConnectionString()))))
        {
            await holder.OpenAsync();
            await using var transaction = await holder.BeginTransactionAsync();
            await using (var hold = new NpgsqlCommand("""LOCK TABLE "FoundationEntries" IN EXCLUSIVE MODE""", holder, transaction)) await hold.ExecuteNonQueryAsync();
            running = calls.Select(call => call()).ToArray();
            var patience = Stopwatch.StartNew();
            while (await App.OutsideTheApp.ScalarAsync<int>("SELECT count(DISTINCT pid)::int FROM pg_locks WHERE NOT granted AND database = (SELECT oid FROM pg_database WHERE datname = current_database())") < running.Length)
            {
                patience.Elapsed.ShouldBeLessThan(TimeSpan.FromSeconds(20), "all wait at the table");
                await Task.Delay(20);
            }
            await transaction.CommitAsync();
        }

        return await Task.WhenAll(running);
    }

    [Fact]
    [Trait("Case", "ANS-018")]
    public async Task The_content_reads_back_letter_for_letter()
    {
        const string content = """{"b":  1, "a": "«٣ مرات»", "b2": 1.50}""";
        var owner = Caller.Of((await Data.Clinic().Trial()).Owner);

        (await AskAsync(owner, x => x.SaveDraftAsync(Form, content, new SeenVersion(null, null)))).ShouldSucceed();
        (await DraftAsync(owner)).Content.ShouldBe(content);
        (await AskAsync(owner, x => x.PublishAsync(Form))).ShouldSucceed();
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

        // Another id of the kind, and the same id of another kind
        foreach (var thing in new[] { Form with { Id = "2" }, Form with { Kind = "examplePrintout" } })
        {
            (await SaveAsync(owner, "other", null, thing)).ShouldSucceed();
            (await AskAsync(owner, x => x.PublishAsync(thing))).ShouldSucceed().ShouldBe(1);
        }
    }

    [Fact]
    [Trait("Case", "ANS-026")]
    public async Task Publishing_without_a_draft_is_refused_as_changed_by_other_also_right_after_a_publish()
    {
        var owner = Caller.Of((await Data.Clinic().Trial()).Owner);

        (await AskAsync(owner, x => x.PublishAsync(Form))).ShouldBeRefused(HttpStatusCode.Conflict, "changedByOther");
        (await PublishAsync(owner, "one")).ShouldBe(1);
        (await AskAsync(owner, x => x.PublishAsync(Form))).ShouldBeRefused(HttpStatusCode.Conflict, "changedByOther");

        (await PublishedAsync(owner)).Number.ShouldBe(1);
        (await PublishedAsync(owner, 2)).ShouldBeNull();
    }

    [Fact]
    [Trait("Case", "ANS-027")]
    public async Task Of_two_who_publish_one_draft_at_the_same_moment_one_gets_the_number_and_the_other_is_refused()
    {
        var trial = await Data.Clinic().Trial();
        Caller[] both = [Caller.Of(trial.Owner), Caller.Of(await Data.Staff(trial).WithRole("Owner"))];
        (await SaveAsync(both[0], "one", null)).ShouldSucceed();

        var results = await AtTheSameMomentAsync(both.Select(caller => (Func<Task<Result<int>>>)(() => AskAsync(caller, x => x.PublishAsync(Form)))));

        results.Single(r => r.IsSuccess).Data.ShouldBe(1);
        results.Single(r => !r.IsSuccess).ShouldBeRefused(HttpStatusCode.Conflict, "changedByOther");
        ShouldRead((await PublishedAsync(both[0])).Content, "one");
        (await PublishedAsync(both[0], 2)).ShouldBeNull("one draft is one version");
        (await DraftAsync(both[0])).ShouldBeNull();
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
