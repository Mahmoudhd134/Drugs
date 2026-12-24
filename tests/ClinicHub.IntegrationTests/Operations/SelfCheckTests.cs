using System.Diagnostics;
using System.Net;
using System.Text.Json.Nodes;
using ClinicHub.Application.Common.Abstractions;
using ClinicHub.Application.Features.Operations.SelfCheck;
using ClinicHub.Domain.Operations;
using ClinicHub.IntegrationTests.Attachments.TestHost;
using ClinicHub.IntegrationTests.Harness.Assertions;
using ClinicHub.IntegrationTests.Harness.Clients;
using ClinicHub.IntegrationTests.Harness.Databases;
using ClinicHub.IntegrationTests.Harness.Hosting;
using ClinicHub.IntegrationTests.Operations.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Shouldly;
using LineState = ClinicHub.IntegrationTests.Operations.TestHost.DatabaseLine.LineState;

namespace ClinicHub.IntegrationTests.Operations;

/// <summary><c>GET /self-check</c> and the check behind it, on the real database and the real files' folder. Its times (3 minutes, 30 seconds) are unit tests.</summary>
[Collection(OperationsCollection3.Name)]
[Trait("Area", "operations")]
public class SelfCheckTests(SelfCheckAppFixture app) : IntegrationTest(app)
{
    private const string Address = "/api/v1/self-check";

    /// <summary>At the end, not in the set-up: the reset before the next test already needs the database.</summary>
    public override Task DisposeAsync()
    {
        app.Line.State = LineState.Open;
        return base.DisposeAsync();
    }

    private static Task CheckAsync(ClinicHubFactory copy) => copy.Services.Get<ISelfCheck>().RunAsync(CancellationToken.None);

    /// <summary>What anyone gets: 200 for yes, 503 for no with these parts.</summary>
    private static async Task<JsonObject> ShouldAnswerAsync(ClinicHubFactory copy, params string[] stopped)
    {
        var works = stopped.Length == 0;
        var response = await new ApiClient(copy).GetAsync(Address);
        await response.ShouldBeAsync(works ? HttpStatusCode.OK : HttpStatusCode.ServiceUnavailable);
        var answer = (await response.ReadNodeAsync()).AsObject();
        answer["works"].GetValue<bool>().ShouldBe(works);
        answer["stopped"].AsArray().Select(p => p.GetValue<string>()).ShouldBe(stopped, ignoreOrder: true);
        return answer;
    }

    /// <summary>Nothing can be written in the files' folder until disposed: a file stands in its place, which stops every system alike.</summary>
    private static IDisposable FilesStopped(ClinicHubFactory copy) => new StoppedFolder(copy.AttachmentRoot);

    [Fact]
    [Trait("Tier", "Smoke")]
    [Trait("Case", "RUN-001")]
    public async Task When_all_is_well_the_answer_is_yes_the_version_and_the_time_of_the_check_and_nothing_else()
    {
        await CheckAsync(App.Factory);

        var answer = await ShouldAnswerAsync(App.Factory);

        answer.Select(p => p.Key).ShouldBe(["works", "stopped", "version", "checkedAt"], ignoreOrder: true);
        answer["checkedAt"].GetValue<DateTime>().ShouldBe(App.Factory.Now());
        // The build's version with its commit, and no more
        answer["version"].GetValue<string>().ShouldMatch(@"^\d+\.\d+\.\d+[\w.-]*\+[0-9a-f]{7,40}$");
    }

    [Fact]
    [Trait("Tier", "Smoke")]
    [Trait("Case", "RUN-002")]
    public async Task The_part_that_stopped_is_named_and_yes_comes_back_with_it()
    {
        app.Line.State = LineState.Refused;
        await CheckAsync(App.Factory);
        await ShouldAnswerAsync(App.Factory, "data");

        app.Line.State = LineState.Open;
        using (FilesStopped(App.Factory))
        {
            await CheckAsync(App.Factory);
            await ShouldAnswerAsync(App.Factory, "files");

            app.Line.State = LineState.Refused;
            await CheckAsync(App.Factory);
            await ShouldAnswerAsync(App.Factory, "data", "files");
        }

        app.Line.State = LineState.Open;
        await CheckAsync(App.Factory);
        await ShouldAnswerAsync(App.Factory);
    }

    [Fact]
    [Trait("Case", "RUN-005")]
    public async Task Ten_questions_start_no_check_and_get_the_same_time()
    {
        await CheckAsync(App.Factory);
        var checkedAt = App.Factory.Now();
        var row = await RowAsync();
        var connections = app.Line.Asked;
        Clock.Advance(TimeSpan.FromMinutes(2));

        for (var i = 0; i < 10; i++)
            (await ShouldAnswerAsync(App.Factory))["checkedAt"].GetValue<DateTime>().ShouldBe(checkedAt);

        app.Line.Asked.ShouldBe(connections);
        (await RowAsync()).ShouldBeEquivalentTo(row);
    }

    [Fact]
    [Trait("Case", "RUN-006")]
    public async Task Right_after_the_start_and_before_any_check_the_answer_is_no_without_a_part()
    {
        await using var started = app.CreateCopy(isTrial: false);

        var response = await new ApiClient(started).GetAsync(Address);

        await response.ShouldBeAsync(HttpStatusCode.ServiceUnavailable);
        var answer = await response.ReadNodeAsync();
        answer["works"].GetValue<bool>().ShouldBeFalse();
        answer["stopped"].AsArray().ShouldBeEmpty();
        answer.ShouldHaveNull("checkedAt");
    }

    [Fact]
    [Trait("Case", "RUN-008")]
    public async Task A_day_of_checks_leaves_one_row_and_one_file_and_changes_nothing_else()
    {
        await Data.Clinic();
        var disk = new AttachmentDisk(App.Factory.AttachmentRoot);
        await File.WriteAllTextAsync(Path.Combine(disk.Root, "example-of-a-clinic"), "kept");
        var tables = new EveryTable(App.Factory.ConnectionString);
        var (before, filesBefore) = (await tables.ContentsAsync(), disk.All());

        // Every half hour is enough to show what piles up
        for (var i = 0; i < 48; i++)
        {
            await CheckAsync(App.Factory);
            Clock.Advance(TimeSpan.FromMinutes(30));
        }

        var after = await tables.ContentsAsync();
        after.Where(t => t.Value != before[t.Key]).Select(t => t.Key).ShouldBe(["SelfCheck"]);
        (await RowAsync()).Id.ShouldBe(1);
        // Added, changed or gone, by its path
        var touched = disk.All().Except(filesBefore).Concat(filesBefore.Except(disk.All())).Select(f => f.Split('|')[0]).Distinct().ToList();
        touched.ShouldBe(["self-check.txt"]);
    }

    [Fact]
    [Trait("Case", "RUN-009")]
    public async Task A_row_that_reads_back_differently_stops_the_data()
    {
        await App.OutsideTheApp.ExecuteAsync("""
            CREATE FUNCTION example_other_value() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN NEW."Value" := gen_random_uuid(); RETURN NEW; END $$;
            CREATE TRIGGER example_other_value BEFORE INSERT OR UPDATE ON "SelfCheck" FOR EACH ROW EXECUTE FUNCTION example_other_value();
            """);
        try
        {
            await CheckAsync(App.Factory);
            await ShouldAnswerAsync(App.Factory, "data");
        }
        finally
        {
            await App.OutsideTheApp.ExecuteAsync("""DROP TRIGGER example_other_value ON "SelfCheck"; DROP FUNCTION example_other_value();""");
        }
    }

    [Fact]
    [Trait("Case", "RUN-010")]
    public async Task With_the_database_down_the_address_answers_within_a_second_and_never_asks_it()
    {
        app.Line.State = LineState.Refused;
        await CheckAsync(App.Factory);
        // Worse than down: whoever asked it now would wait for ever
        app.Line.State = LineState.Silent;
        var connections = app.Line.Asked;

        var watch = Stopwatch.StartNew();
        await ShouldAnswerAsync(App.Factory, "data");

        watch.Elapsed.ShouldBeLessThan(TimeSpan.FromSeconds(1));
        app.Line.Asked.ShouldBe(connections);
    }

    [Theory]
    [Trait("Case", "RUN-011")]
    [InlineData(LineState.Open)]
    [InlineData(LineState.Refused)]
    public async Task Nothing_may_keep_the_answer_and_the_errors_text_is_not_in_it(LineState state)
    {
        app.Line.State = state;
        await CheckAsync(App.Factory);

        var response = await Anonymous().GetAsync(Address);

        await response.ShouldBeAsync(state == LineState.Open ? HttpStatusCode.OK : HttpStatusCode.ServiceUnavailable);
        response.Headers.CacheControl.ShouldNotBeNull().NoStore.ShouldBeTrue();
        var body = await response.Content.ReadAsStringAsync();
        foreach (var part in new[] { DatabaseLine.ErrorText, "192.0.2.44", "example_user", "Npgsql", "Exception" })
            body.ShouldNotContain(part);
    }

    [Theory]
    [Trait("Case", "RUN-012")]
    [InlineData(true)]
    [InlineData(false)]
    public async Task The_check_works_the_same_in_a_trial_copy_and_in_a_real_one(bool isTrial)
    {
        await using var copy = app.CreateCopy(isTrial);

        await CheckAsync(copy);
        await ShouldAnswerAsync(copy);

        using (FilesStopped(copy))
        {
            app.Line.State = LineState.Refused;
            await CheckAsync(copy);
            await ShouldAnswerAsync(copy, "data", "files");
        }
    }

    [Theory]
    [Trait("Case", "RUN-025")]
    [InlineData(true)]
    [InlineData(false)]
    public async Task Without_a_login_the_browser_is_told_only_whether_this_is_a_trial_copy(bool isTrial)
    {
        await using var copy = app.CreateCopy(isTrial);

        var response = await new ApiClient(copy).GetAsync("/api/v1/deployment");

        await response.ShouldBeOkAsync();
        var answer = (await response.ReadNodeAsync()).AsObject();
        answer.ShouldHaveSingleItem().Key.ShouldBe("isTrialCopy");
        answer["isTrialCopy"].GetValue<bool>().ShouldBe(isTrial);
    }

    private Task<SelfCheckRow> RowAsync() => App.QueryDbAsync(db => db.SelfCheck.AsNoTracking().SingleAsync());

    private sealed class StoppedFolder : IDisposable
    {
        private readonly string root;
        private readonly string aside;

        public StoppedFolder(string root)
        {
            this.root = root;
            aside = root + "-aside";
            Directory.Move(root, aside);
            File.WriteAllText(root, "");
        }

        public void Dispose()
        {
            File.Delete(root);
            Directory.Move(aside, root);
        }
    }

    [Fact]
    [Trait("Case", "RUN-015")]
    public async Task The_background_rounds_log_none_of_their_commands_at_information_and_their_failures_still()
    {
        var clinic = await Data.Clinic();
        var due = App.Factory.Now().AddMinutes(-1);
        await App.Factory.InScopeAsync(clinic.Id, async services =>
        {
            var db = services.Get<IAppDbContext>();
            db.TimedTasks.Add(new TimedTask
            {
                Module = "examples", Key = "example:round", Work = "examples.none", Subject = "1",
                DueAt = due, UsefulUntil = due.AddHours(1), State = "waitingForItsTime",
            });
            return await db.SaveChangesAsync();
        });
        var logs = new CapturedLogs();
        await using var copy = app.CreateRunningCopy(logs);
        List<CapturedLogs.Entry> Commands(string table) => logs.All.Where(e => e.Category == DbLoggerCategory.Database.Command.Name && e.Message.Contains($"\"{table}\"")).ToList();

        await UntilAsync(async () => await App.QueryDbAsync(db => db.TimedTasks.IgnoreQueryFilters().AnyAsync(t => t.Key == "example:round" && t.State != "waitingForItsTime")), "the round of the timed work");
        await UntilAsync(() => Task.FromResult(copy.Services.Get<ISelfCheck>().Last.CheckedAt is not null), "the self-check");
        foreach (var table in new[] { "TimedTasks", "SelfCheck" }) Commands(table).ShouldBeEmpty();

        // Anyone else's command on the same table is logged as before
        await copy.InScopeAsync(clinic.Id, services => services.Get<IAppDbContext>().TimedTasks.CountAsync());
        Commands("TimedTasks").ShouldHaveSingleItem().Level.ShouldBe(LogLevel.Information);

        app.Line.State = LineState.Refused;
        copy.Clock.Advance(TimeSpan.FromMinutes(1));
        await UntilAsync(() => Task.FromResult(logs.All.Any(e => e.Level == LogLevel.Error && e.Message.StartsWith("A round of "))), "the failed round to be told");
    }

    private static async Task UntilAsync(Func<Task<bool>> isSo, string what)
    {
        var patience = Stopwatch.StartNew();
        while (!await isSo())
        {
            patience.Elapsed.ShouldBeLessThan(OperationsKit.Patience, what);
            await Task.Delay(20);
        }
    }
}
