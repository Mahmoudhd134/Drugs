using System.Data.Common;
using ClinicHub.Application.Common.Abstractions;
using ClinicHub.Application.Common.Results;
using ClinicHub.Domain.Catalog;
using ClinicHub.Infrastructure.Database;
using ClinicHub.IntegrationTests.Harness.Assertions;
using ClinicHub.IntegrationTests.Harness.Builders;
using ClinicHub.IntegrationTests.Harness.Hosting;
using ClinicHub.IntegrationTests.Operations.TestHost;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Shouldly;

namespace ClinicHub.IntegrationTests.Operations;

/// <summary><see cref="IAfterCommit"/>, on the real database: only what was really committed, and once. Beside it, <see cref="IPostCommitActions"/> as before.</summary>
[Collection(OperationsCollection2.Name)]
[Trait("Area", "operations")]
public class AfterCommitTests(OperationsAppFixture app) : IntegrationTest(app)
{
    private static readonly Result Refused = Result.Failure(CommonErrors.Conflict);

    /// <summary>What ran, in order.</summary>
    private readonly List<string> ran = [];

    private ClinicHandle clinic;

    protected override async Task SetUpAsync() => clinic = await Data.Clinic();

    private Task<Result> SendAsync(Func<IServiceProvider, Task<Result>> work, ClinicHubFactory copy = null) =>
        (copy ?? App.Factory).InScopeAsync(clinic.Id, services => services.Get<ISender>().Send(new ExampleCommand(work)));

    private Task QueueAsync(IServiceProvider services, string name) => services.Get<IAfterCommit>().AddAsync(_ =>
    {
        ran.Add(name);
        return Task.CompletedTask;
    });

    private Task QueueOldAsync(IServiceProvider services, string name) => services.Get<IPostCommitActions>().AddAsync(_ =>
    {
        ran.Add(name);
        return Task.CompletedTask;
    });

    private static async Task<string> SaveAsync(IServiceProvider services, string name = null)
    {
        name ??= Unique.Name("Protocol", "بروتوكول");
        var db = services.Get<IAppDbContext>();
        db.Protocols.Add(new Protocol { Name = name });
        await db.SaveChangesAsync();
        return name;
    }

    /// <summary>On a connection of its own: what others see.</summary>
    private Task<int> SavedAsync(string name) => App.QueryDbAsync(db => db.Protocols.IgnoreQueryFilters().CountAsync(p => p.Name == name));

    [Theory]
    [Trait("Tier", "Smoke")]
    [Trait("Case", "REQ-050")]
    [InlineData(false)]
    [InlineData(true)]
    public async Task It_runs_once_after_the_commit_and_sees_the_saved_data(bool committedThoughRefused)
    {
        string name = null;
        var seen = new List<int>();
        async Task<Result> Work(IServiceProvider services)
        {
            name = await SaveAsync(services);
            await services.Get<IAfterCommit>().AddAsync(async _ => seen.Add(await SavedAsync(name)));
            seen.ShouldBeEmpty();
            return committedThoughRefused ? Refused : Result.Success();
        }

        var result = await App.Factory.InScopeAsync(clinic.Id, services => services.Get<ISender>().Send<Result>(
            committedThoughRefused ? new ExampleCommandThatCommitsAnyway(Work) : new ExampleCommand(Work)));

        result.IsSuccess.ShouldBe(!committedThoughRefused);
        seen.ShouldBe([1]);
    }

    [Fact]
    [Trait("Case", "REQ-051")]
    public async Task It_never_runs_when_the_command_answers_a_failure()
    {
        string name = null;

        var result = await SendAsync(async services =>
        {
            name = await SaveAsync(services);
            await QueueAsync(services, "new");
            return Refused;
        });

        result.IsSuccess.ShouldBeFalse();
        ran.ShouldBeEmpty();
        (await SavedAsync(name)).ShouldBe(0);
    }

    [Fact]
    [Trait("Case", "REQ-051")]
    public async Task It_never_runs_when_the_save_fails()
    {
        await Should.ThrowAsync<DbUpdateException>(() => SendAsync(async services =>
        {
            await QueueAsync(services, "new");
            await SaveAsync(services, new string('x', 300));
            return Result.Success();
        }));

        ran.ShouldBeEmpty();
    }

    [Fact]
    [Trait("Case", "REQ-051")]
    public async Task It_never_runs_when_the_commit_itself_fails()
    {
        await using var copy = app.CreateCopy(services: services =>
            services.ConfigureDbContext<AppDbContext>((_, options) => options.AddInterceptors(new FailingCommit())));
        string name = null;

        await Should.ThrowAsync<ExampleCommitException>(() => SendAsync(async services =>
        {
            name = await SaveAsync(services);
            await QueueAsync(services, "new");
            return Result.Success();
        }, copy));

        ran.ShouldBeEmpty();
        (await SavedAsync(name)).ShouldBe(0);
    }

    [Fact]
    [Trait("Case", "REQ-051")]
    public async Task What_a_refused_command_queued_does_not_run_with_the_next_one_of_the_same_caller()
    {
        await App.Factory.InScopeAsync(clinic.Id, async services =>
        {
            foreach (var (name, answer) in new[] { ("refused", Refused), ("saved", Result.Success()) })
                await services.Get<ISender>().Send(new ExampleCommand(async inner =>
                {
                    await QueueAsync(inner, name);
                    return answer;
                }));
        });

        ran.ShouldBe(["saved"]);
    }

    [Fact]
    [Trait("Case", "REQ-052")]
    [Trait("Case", "REQ-055")]
    public async Task After_a_passing_database_error_only_what_the_last_try_queued_runs()
    {
        await using var copy = app.CreateCopy(services: services => services.ConfigureDbContext<AppDbContext>((_, options) =>
            options.UseNpgsql(App.Factory.ConnectionString, npgsql => npgsql.EnableRetryOnFailure(3, TimeSpan.Zero, null))));
        var name = Unique.Name("Protocol", "بروتوكول");
        var tries = 0;

        var result = await SendAsync(async services =>
        {
            tries++;
            await SaveAsync(services, name);
            await QueueAsync(services, $"new of try {tries}");
            await QueueOldAsync(services, $"old of try {tries}");
            if (tries < 3)
                await services.Get<AppDbContext>().Database.ExecuteSqlRawAsync(
                    "DO $$ BEGIN RAISE EXCEPTION 'passing' USING ERRCODE = 'serialization_failure'; END $$");
            return Result.Success();
        }, copy);

        result.ShouldSucceed();
        tries.ShouldBe(3);
        (await SavedAsync(name)).ShouldBe(1);
        ran.Where(r => r.StartsWith("new")).ShouldBe(["new of try 3"]);
        // The older ones run for every try, as before
        ran.Where(r => r.StartsWith("old")).ShouldBe(["old of try 1", "old of try 2", "old of try 3"]);
    }

    [Theory]
    [Trait("Case", "REQ-053")]
    [InlineData(false)]
    [InlineData(true)]
    public async Task Of_an_inner_command_that_goes_back_and_an_outer_one_that_commits_only_the_outer_ones_run(bool innerThrows)
    {
        string inner = null, outer = null;

        (await SendAsync(async services =>
        {
            outer = await SaveAsync(services);
            await QueueAsync(services, "outer before");
            try
            {
                (await services.Get<ISender>().Send(new ExampleCommand(async _ =>
                {
                    inner = await SaveAsync(services);
                    await QueueAsync(services, "inner");
                    // Its own part ended well, and goes with it
                    (await services.Get<ISender>().Send(new ExampleCommand(async _ =>
                    {
                        await QueueAsync(services, "innermost");
                        return Result.Success();
                    }))).ShouldSucceed();
                    return innerThrows ? throw new InvalidOperationException("example fault") : Refused;
                }))).IsSuccess.ShouldBeFalse();
            }
            catch (InvalidOperationException) when (innerThrows)
            {
                // The outer one goes on without it
            }
            await QueueAsync(services, "outer after");
            return Result.Success();
        })).ShouldSucceed();

        ran.ShouldBe(["outer before", "outer after"]);
        (await SavedAsync(outer)).ShouldBe(1);
        (await SavedAsync(inner)).ShouldBe(0);
    }

    [Theory]
    [Trait("Case", "REQ-053")]
    [InlineData(true)]
    [InlineData(false)]
    public async Task What_an_inner_command_queued_waits_for_the_outer_commit(bool outerCommits)
    {
        await SendAsync(async services =>
        {
            (await services.Get<ISender>().Send(new ExampleCommand(async _ =>
            {
                await QueueAsync(services, "inner");
                return Result.Success();
            }))).ShouldSucceed();
            ran.ShouldBeEmpty();
            return outerCommits ? Result.Success() : Refused;
        });

        ran.ShouldBe(outerCommits ? ["inner"] : []);
    }

    [Fact]
    [Trait("Case", "REQ-054")]
    public async Task One_that_throws_is_logged_the_others_run_and_the_caller_keeps_its_success()
    {
        var logs = new CapturedLogs();
        await using var copy = app.CreateCopy(logs: logs);
        string name = null;

        var result = await SendAsync(async services =>
        {
            name = await SaveAsync(services);
            await QueueAsync(services, "before");
            await services.Get<IAfterCommit>().AddAsync(_ => throw new InvalidOperationException("no way to +201000000001"));
            await QueueAsync(services, "after");
            return Result.Success();
        }, copy);

        result.ShouldSucceed();
        ran.ShouldBe(["before", "after"]);
        (await SavedAsync(name)).ShouldBe(1);
        logs.Of<TransactionRunner>(LogLevel.Error).ShouldHaveSingleItem().ShouldContain(nameof(InvalidOperationException));
        // Its text may hold what a log must not
        logs.All.ShouldNotContain(e => $"{e.Message} {e.Exception}".Contains("+201000000001"));
    }

    [Theory]
    [Trait("Case", "REQ-055")]
    [InlineData(true)]
    [InlineData(false)]
    public async Task The_older_actions_run_after_the_end_committed_or_not(bool commits)
    {
        await SendAsync(async services =>
        {
            await SaveAsync(services);
            await QueueOldAsync(services, "old");
            ran.ShouldBeEmpty();
            return commits ? Result.Success() : Refused;
        });

        ran.ShouldBe(["old"]);
    }

    [Fact]
    [Trait("Case", "REQ-055")]
    public async Task The_older_actions_run_after_an_exception_too()
    {
        await Should.ThrowAsync<DbUpdateException>(() => SendAsync(async services =>
        {
            await QueueOldAsync(services, "old");
            await SaveAsync(services, new string('x', 300));
            return Result.Success();
        }));

        ran.ShouldBe(["old"]);
    }

    [Fact]
    [Trait("Case", "REQ-057")]
    public async Task It_runs_after_the_older_actions_whatever_was_queued_first()
    {
        (await SendAsync(async services =>
        {
            await QueueAsync(services, "new");
            await QueueOldAsync(services, "old");
            return Result.Success();
        })).ShouldSucceed();

        ran.ShouldBe(["old", "new"]);
    }

    [Fact]
    [Trait("Case", "REQ-056")]
    public async Task With_no_transaction_open_it_runs_at_once()
    {
        await App.Factory.InScopeAsync(clinic.Id, async services =>
        {
            await QueueAsync(services, "now");
            ran.ShouldBe(["now"]);
        });

        ran.ShouldBe(["now"]);
    }

    [Fact]
    [Trait("Case", "REQ-055")]
    public async Task With_no_transaction_open_an_older_action_runs_at_once_and_one_that_fails_is_logged()
    {
        var logs = new CapturedLogs();
        await using var copy = app.CreateCopy(logs: logs);

        await copy.InScopeAsync(clinic.Id, async services =>
        {
            await QueueOldAsync(services, "now");
            ran.ShouldBe(["now"]);
            await services.Get<IPostCommitActions>().AddAsync(_ => throw new InvalidOperationException("example fault"));
        });

        ran.ShouldBe(["now"]);
        logs.Of<TransactionRunner>(LogLevel.Error).ShouldHaveSingleItem();
    }

    /// <summary>Two commands of one caller, one after the other, and something queued between them and after them.</summary>
    [Theory]
    [Trait("Case", "REQ-112")]
    [InlineData(false)]
    [InlineData(true)]
    public async Task What_ran_after_one_command_does_not_run_again_after_the_next_and_between_them_it_runs_at_once(bool firstFails)
    {
        await App.Factory.InScopeAsync(clinic.Id, async services =>
        {
            foreach (var (name, answer) in new[] { ("first", firstFails ? Refused : Result.Success()), ("second", Result.Success()) })
            {
                ran.Clear();
                (await services.Get<ISender>().Send(new ExampleCommand(async inner =>
                {
                    await QueueOldAsync(inner, $"{name}, however it ends");
                    await QueueAsync(inner, $"{name}, committed");
                    return answer;
                }))).IsSuccess.ShouldBe(answer.IsSuccess);
                ran.ShouldBe(answer.IsSuccess ? [$"{name}, however it ends", $"{name}, committed"] : [$"{name}, however it ends"]);

                ran.Clear();
                await QueueOldAsync(services, "old, after it");
                await QueueAsync(services, "new, after it");
                ran.ShouldBe(["old, after it", "new, after it"], "no command runs, so nothing waits");
            }
        });
    }

    /// <summary>A service that remembers in memory what the command saved.</summary>
    [Theory]
    [Trait("Case", "REQ-114")]
    [InlineData(true, false, 1)]
    [InlineData(false, false, 0)]
    [InlineData(false, true, 0)]
    public async Task What_is_kept_in_memory_about_saved_rows_goes_back_with_a_command_that_failed(bool commits, bool throws, int kept)
    {
        await using var copy = app.CreateCopy(services: services =>
        {
            services.AddScoped<ExampleMemory>();
            services.AddScoped<IRolledBack>(provider => provider.GetRequiredService<ExampleMemory>());
        });

        await copy.InScopeAsync(clinic.Id, async services =>
        {
            var memory = services.Get<ExampleMemory>();
            var send = () => services.Get<ISender>().Send(new ExampleCommand(async inner =>
            {
                await SaveAsync(inner);
                memory.Saved++;
                return throws ? throw new InvalidOperationException("example fault") : commits ? Result.Success() : Refused;
            }));
            if (throws)
                await Should.ThrowAsync<InvalidOperationException>(send);
            else
                (await send()).IsSuccess.ShouldBe(commits);

            memory.Saved.ShouldBe(kept);
        });
    }

    private sealed class ExampleMemory : IRolledBack
    {
        public int Saved { get; set; }

        public Action Remember()
        {
            var before = Saved;
            return () => Saved = before;
        }
    }

    [Theory]
    [Trait("Case", "REQ-056")]
    [InlineData(false)]
    [InlineData(true)]
    public async Task In_a_transaction_the_runner_did_not_open_it_throws_and_nothing_runs(bool insideACommand)
    {
        await App.Factory.InScopeAsync(clinic.Id, async services =>
        {
            await using var transaction = await services.Get<AppDbContext>().Database.BeginTransactionAsync();
            await Should.ThrowAsync<InvalidOperationException>(async () =>
            {
                if (insideACommand)
                    await services.Get<ISender>().Send(new ExampleCommand(async _ =>
                    {
                        await QueueAsync(services, "new");
                        return Result.Success();
                    }));
                else
                    await QueueAsync(services, "new");
            });
            await transaction.CommitAsync();
        });

        ran.ShouldBeEmpty();
    }

    private sealed class ExampleCommitException() : Exception("example: the commit failed");

    private sealed class FailingCommit : DbTransactionInterceptor
    {
        public override ValueTask<InterceptionResult> TransactionCommittingAsync(DbTransaction transaction, TransactionEventData eventData,
            InterceptionResult result, CancellationToken cancellationToken = default) =>
            // The application's own start commits too: only a command's fails
            eventData.Context!.ChangeTracker.Entries<Protocol>().Any() ? throw new ExampleCommitException() : ValueTask.FromResult(result);
    }
}
