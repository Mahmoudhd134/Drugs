using ClinicHub.Application.Common.Abstractions;
using ClinicHub.Application.Common.Access;
using ClinicHub.Application.Features.Foundation.Contract;
using ClinicHub.IntegrationTests.Foundation.TestHost;
using ClinicHub.IntegrationTests.Harness.Assertions;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Shouldly;
using System.Text.Json;

namespace ClinicHub.IntegrationTests.Foundation;

/// <summary>A place read on the real database (foundation tech § Places); the example "Forms" always fails there.</summary>
[Collection(FoundationCollection.Name)]
[Trait("Area", "access")]
public class PlaceTests(FoundationAppFixture app) : FoundationTest(app)
{
    private static Task<IReadOnlyList<Announced<SetupLineState>>> ReadLinesAsync(IServiceProvider services) =>
        services.GetRequiredService<IPlaceReader>().ReadAsync<ISetupLine, NoQuestion, SetupLineState>(NoQuestion.Value);

    private static void ShouldHaveFormsAloneFailed(IReadOnlyList<Announced<SetupLineState>> lines)
    {
        // The application's own two lines and the three of the examples
        lines.Select(l => (l.Line, l.Failed)).ShouldBe([(Part.Staff, false), (Part.Services, false), (Part.Forms, true), (Part.ClinicProfile, false), (Part.Printouts, false)]);
        lines[2].Answers.ShouldBeEmpty();
        foreach (var after in lines.Skip(3))
            after.Answers.ShouldHaveSingleItem("asked after the failure, on the same context");
    }

    [Fact]
    [Trait("Case", "PLACE-007")]
    public async Task A_failed_query_harms_neither_those_asked_after_it_nor_the_callers_transaction()
    {
        var trial = await Data.Clinic().Trial();

        await Host.AsAsync(Caller.Of(trial.Owner), async services =>
        {
            var (db, clock) = (services.GetRequiredService<IAppDbContext>(), services.GetRequiredService<TimeProvider>());
            return await services.GetRequiredService<ITransactionRunner>().RunAsync(async token =>
            {
                db.FoundationEntries.Add(ExampleModules.Row("before", clock));
                await db.SaveChangesAsync(token);
                ShouldHaveFormsAloneFailed(await ReadLinesAsync(services));
                db.FoundationEntries.Add(ExampleModules.Row("after", clock));
                return await db.SaveChangesAsync(token);
            }, _ => true);
        });

        (await Host.EntriesAsync(trial.Id)).Select(e => e.Subject).ShouldBe(["before", "after"]);
    }

    [Fact]
    [Trait("Case", "PLACE-035")]
    public async Task A_line_that_hides_its_own_failed_query_has_failed_all_the_same_in_a_transaction()
    {
        ExampleFormsLine.HidesItsFailure.Value = true;
        var trial = await Data.Clinic().Trial();

        await Host.AsAsync(Caller.Of(trial.Owner), async services =>
        {
            var (db, clock) = (services.GetRequiredService<IAppDbContext>(), services.GetRequiredService<TimeProvider>());
            return await services.GetRequiredService<ITransactionRunner>().RunAsync(async token =>
            {
                ShouldHaveFormsAloneFailed(await ReadLinesAsync(services));
                db.FoundationEntries.Add(ExampleModules.Row("after", clock));
                return await db.SaveChangesAsync(token);
            }, _ => true);
        });

        (await Host.EntriesAsync(trial.Id)).Select(e => e.Subject).ShouldBe(["after"]);
    }

    [Fact]
    [Trait("Case", "PLACE-007")]
    public async Task With_no_transaction_open_the_others_answer_too() =>
        ShouldHaveFormsAloneFailed(await Host.AsAsync(Caller.Of((await Data.Clinic().Trial()).Owner), ReadLinesAsync));

    [Fact]
    [Trait("Case", "PLACE-032")]
    public async Task What_a_failed_line_had_added_is_never_saved_and_what_the_caller_had_is()
    {
        var trial = await Data.Clinic().Trial();

        foreach (var inTransaction in new[] { true, false })
            await Host.AsAsync(Caller.Of(trial.Owner), async services =>
            {
                var (db, clock) = (services.GetRequiredService<IAppDbContext>(), services.GetRequiredService<TimeProvider>());
                async Task<int> WorkAsync(CancellationToken token)
                {
                    db.FoundationEntries.Add(ExampleModules.Row($"the caller's, {inTransaction}", clock));
                    ShouldHaveFormsAloneFailed(await ReadLinesAsync(services));
                    return await db.SaveChangesAsync(token);
                }
                return inTransaction ? await services.GetRequiredService<ITransactionRunner>().RunAsync(WorkAsync, _ => true) : await WorkAsync(CancellationToken.None);
            });

        (await Host.EntriesAsync(trial.Id)).Select(e => e.Subject).ShouldBe(["the caller's, True", "the caller's, False"]);
    }

    [Fact]
    [Trait("Case", "PLACE-009")]
    public async Task A_failed_part_says_nothing_of_the_exception_and_the_log_names_its_module()
    {
        var trial = await Data.Clinic().Trial();
        Host.Logs.Clear();

        var lines = await Host.AsAsync(Caller.Of(trial.Owner), ReadLinesAsync);

        lines.ShouldContain(l => l.Failed);
        JsonSerializer.Serialize(lines, Json.Options).ShouldNotContain(ExampleFormsLine.MissingTable);
        Host.Logs.All.ShouldContain(e => e.Level >= LogLevel.Warning && e.Message.Contains(nameof(ExampleFormsLine)));
    }

    [Fact]
    [Trait("Case", "PLACE-013")]
    public async Task A_place_read_in_one_clinic_holds_nothing_of_another()
    {
        var (first, second) = (await Data.Clinic().Trial(), await Data.Clinic().Trial());

        foreach (var clinic in new[] { first, second })
        {
            var lines = await Host.AsAsync(Caller.Of(clinic.Owner), ReadLinesAsync);

            lines.Single(l => l.Line == Part.Services).Answers.ShouldHaveSingleItem().State.Values["names"].ShouldBe(clinic.Owner.FullName);
        }
    }
}
