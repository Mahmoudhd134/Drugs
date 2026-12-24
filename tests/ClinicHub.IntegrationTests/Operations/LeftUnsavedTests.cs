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
using Microsoft.Extensions.DependencyInjection;
using Shouldly;

namespace ClinicHub.IntegrationTests.Operations;

/// <summary>What a command that failed had added or changed and not saved: never saved by whoever saves next in the same scope (architecture § 4, transactions).</summary>
[Collection(OperationsCollection2.Name)]
[Trait("Area", "operations")]
public class LeftUnsavedTests(OperationsAppFixture app) : IntegrationTest(app)
{
    private static readonly Result Refused = Result.Failure(CommonErrors.Conflict);

    public enum HowItFails { Refuses, Throws, CanNotSave }

    private static string NewName() => Unique.Name("Protocol", "بروتوكول");

    private static Protocol Add(IServiceProvider services, string name)
    {
        var protocol = new Protocol { Name = name };
        services.Get<IAppDbContext>().Protocols.Add(protocol);
        return protocol;
    }

    private static Task SaveAsync(IServiceProvider services) => services.Get<IAppDbContext>().SaveChangesAsync();

    private static Task<Result> SendAsync(IServiceProvider services, Func<IServiceProvider, Task<Result>> work) => services.Get<ISender>().Send(new ExampleCommand(work));

    /// <summary>Whose each is, on a connection of its own.</summary>
    private Task<List<int>> ClinicsOfAsync(string name) =>
        App.QueryDbAsync(db => db.Protocols.IgnoreQueryFilters().Where(p => p.Name == name).Select(p => p.ClinicId).ToListAsync());

    private static async Task ShouldFailAsync(Func<Task<Result>> send)
    {
        var succeeded = false;
        try
        {
            succeeded = (await send()).IsSuccess;
        }
        catch (Exception)
        {
            // The caller goes on, as a round does with its next clinic
        }
        succeeded.ShouldBeFalse();
    }

    /// <summary>Adds a row and fails with it unsaved.</summary>
    private static Func<IServiceProvider, Task<Result>> Failing(HowItFails how, string name) => async services =>
    {
        Add(services, name);
        switch (how)
        {
            case HowItFails.Refuses:
                return Refused;
            case HowItFails.CanNotSave:
                Add(services, new string('x', 300));
                await SaveAsync(services);
                return Result.Success();
            default:
                throw new InvalidOperationException("example fault");
        }
    };

    [Theory]
    [Trait("Case", "REQ-093")]
    [InlineData(HowItFails.Refuses)]
    [InlineData(HowItFails.Throws)]
    [InlineData(HowItFails.CanNotSave)]
    public async Task What_a_failed_command_left_is_not_saved_by_the_next_one_in_another_clinic_which_goes_well(HowItFails how)
    {
        var (a, b) = (await Data.Clinic(), await Data.Clinic());
        var (left, own) = (NewName(), NewName());

        await App.Factory.InScopeAsync(null, async services =>
        {
            using (services.Get<IClinicScope>().Use(a.Id))
                await ShouldFailAsync(() => SendAsync(services, Failing(how, left)));
            using (services.Get<IClinicScope>().Use(b.Id))
                (await SendAsync(services, async inner =>
                {
                    Add(inner, own);
                    await SaveAsync(inner);
                    return Result.Success();
                })).ShouldSucceed();
        });

        (await ClinicsOfAsync(left)).ShouldBeEmpty();
        (await ClinicsOfAsync(own)).ShouldBe([b.Id]);
    }

    [Fact]
    [Trait("Case", "REQ-094")]
    public async Task After_a_commit_one_action_whose_save_fails_leaves_the_next_ones_save_alone()
    {
        var clinic = await Data.Clinic();
        var (left, own) = (NewName(), NewName());

        await App.Factory.InScopeAsync(clinic.Id, async services => (await SendAsync(services, async inner =>
        {
            await inner.Get<IAfterCommit>().AddAsync(async _ =>
            {
                Add(inner, left);
                Add(inner, new string('x', 300));
                await SaveAsync(inner);
            });
            await inner.Get<IAfterCommit>().AddAsync(async _ =>
            {
                Add(inner, own);
                await SaveAsync(inner);
            });
            return Result.Success();
        })).ShouldSucceed());

        (await ClinicsOfAsync(left)).ShouldBeEmpty();
        (await ClinicsOfAsync(own)).ShouldBe([clinic.Id]);
    }

    [Theory]
    [Trait("Case", "REQ-095")]
    [InlineData(HowItFails.Refuses)]
    [InlineData(HowItFails.Throws)]
    [InlineData(HowItFails.CanNotSave)]
    public async Task What_a_failed_inner_command_added_or_changed_is_not_saved_by_the_outer_one(HowItFails how)
    {
        var clinic = await Data.Clinic();
        var (left, own, changed) = (NewName(), NewName(), NewName());

        await App.Factory.InScopeAsync(clinic.Id, async services => (await SendAsync(services, async outer =>
        {
            var protocol = Add(outer, own);
            await SaveAsync(outer);
            await ShouldFailAsync(() => SendAsync(outer, inner =>
            {
                protocol.Name = changed;
                return Failing(how, left)(inner);
            }));
            await SaveAsync(outer);
            return Result.Success();
        })).ShouldSucceed());

        (await ClinicsOfAsync(left)).ShouldBeEmpty();
        (await ClinicsOfAsync(changed)).ShouldBeEmpty();
        (await ClinicsOfAsync(own)).ShouldBe([clinic.Id]);
    }

    [Theory]
    [Trait("Case", "REQ-096")]
    [InlineData(false)]
    [InlineData(true)]
    public async Task What_the_outer_command_had_not_saved_yet_outlives_an_inner_one_or_a_read_that_saves_and_fails(bool isRead)
    {
        var clinic = await Data.Clinic();
        var (left, own) = (NewName(), NewName());

        await App.Factory.InScopeAsync(clinic.Id, async services => (await SendAsync(services, async outer =>
        {
            Add(outer, own);
            async Task<Result> Inner(IServiceProvider inner)
            {
                Add(inner, left);
                await SaveAsync(inner);
                return isRead ? throw new InvalidOperationException("example fault") : Refused;
            }
            await ShouldFailAsync(() => isRead ? outer.Get<ITransactionRunner>().ReadAsync(_ => Inner(outer)) : SendAsync(outer, Inner));
            await SaveAsync(outer);
            return Result.Success();
        })).ShouldSucceed());

        (await ClinicsOfAsync(left)).ShouldBeEmpty();
        (await ClinicsOfAsync(own)).ShouldBe([clinic.Id]);
    }

    [Fact]
    [Trait("Case", "REQ-097")]
    public async Task What_waits_for_a_commit_may_not_write_the_shared_catalog_its_command_could()
    {
        bool? inside = null, after = null;

        await App.Factory.InScopeAsync(null, async services => (await SendAsync(services, async inner =>
        {
            using (inner.Get<IClinicScope>().UseSharedCatalog())
            {
                inside = inner.Get<IClinicContext>().WritingSharedCatalog;
                await inner.Get<IAfterCommit>().AddAsync(_ =>
                {
                    after = inner.Get<IClinicContext>().WritingSharedCatalog;
                    return Task.CompletedTask;
                });
            }
            return Result.Success();
        })).ShouldSucceed());

        inside.ShouldBe(true);
        after.ShouldBe(false);
    }

    /// <summary>The command is sent while its caller's block is open, so the block doesn't close before the commit.</summary>
    [Fact]
    [Trait("Case", "REQ-097")]
    public async Task What_waits_for_a_commit_inside_an_open_block_may_not_write_the_shared_catalog_either()
    {
        bool? after = null;

        await App.Factory.InScopeAsync(null, async services =>
        {
            using (services.Get<IClinicScope>().UseSharedCatalog())
            {
                (await SendAsync(services, async inner =>
                {
                    await inner.Get<IAfterCommit>().AddAsync(_ =>
                    {
                        after = inner.Get<IClinicContext>().WritingSharedCatalog;
                        return Task.CompletedTask;
                    });
                    return Result.Success();
                })).ShouldSucceed();
                services.Get<IClinicContext>().WritingSharedCatalog.ShouldBeTrue("the caller's block is as it was");
            }
        });

        after.ShouldBe(false);
    }

    /// <summary>The context is what the caller had loaded, so nothing can be put back: all of it is forgotten, and what came after it too.</summary>
    [Theory]
    [Trait("Case", "REQ-113")]
    [InlineData(false)]
    [InlineData(true)]
    public async Task What_a_failed_action_that_emptied_the_context_added_after_it_is_not_saved_by_the_next_one(bool however)
    {
        var clinic = await Data.Clinic();
        var (loaded, left, own) = (NewName(), NewName(), NewName());

        await App.Factory.InScopeAsync(clinic.Id, async services => (await SendAsync(services, async inner =>
        {
            Add(inner, loaded);
            await SaveAsync(inner);
            await QueueAsync(inner, however, _ =>
            {
                inner.Get<AppDbContext>().ChangeTracker.Clear();
                Add(inner, left);
                throw new InvalidOperationException("example fault");
            });
            await QueueAsync(inner, however, async _ =>
            {
                Add(inner, own);
                await SaveAsync(inner);
            });
            return Result.Success();
        })).ShouldSucceed());

        (await ClinicsOfAsync(left)).ShouldBeEmpty();
        (await ClinicsOfAsync(loaded)).ShouldBe([clinic.Id]);
        (await ClinicsOfAsync(own)).ShouldBe([clinic.Id]);
    }

    /// <summary>A changed key is what can't be put back.</summary>
    [Theory]
    [Trait("Case", "REQ-113")]
    [InlineData(false)]
    [InlineData(true)]
    public async Task After_a_failed_action_whose_rows_can_not_be_put_back_the_next_one_saves(bool however)
    {
        var clinic = await Data.Clinic();
        var (loaded, left, own) = (NewName(), NewName(), NewName());

        await App.Factory.InScopeAsync(clinic.Id, async services => (await SendAsync(services, async inner =>
        {
            var protocol = Add(inner, loaded);
            await SaveAsync(inner);
            await QueueAsync(inner, however, _ =>
            {
                Add(inner, left);
                protocol.Id++;
                throw new InvalidOperationException("example fault");
            });
            await QueueAsync(inner, however, async _ =>
            {
                Add(inner, own);
                await SaveAsync(inner);
            });
            return Result.Success();
        })).ShouldSucceed());

        (await ClinicsOfAsync(left)).ShouldBeEmpty();
        (await ClinicsOfAsync(loaded)).ShouldBe([clinic.Id]);
        (await ClinicsOfAsync(own)).ShouldBe([clinic.Id]);
    }

    private static Task QueueAsync(IServiceProvider services, bool however, Func<CancellationToken, Task> action) =>
        however ? services.Get<IPostCommitActions>().AddAsync(action) : services.Get<IAfterCommit>().AddAsync(action);

    /// <summary>Both queues: what runs only after a commit, and what runs however it ended.</summary>
    [Theory]
    [Trait("Case", "REQ-108")]
    [InlineData(false)]
    [InlineData(true)]
    public async Task What_a_failed_action_after_the_commit_left_unsaved_is_not_saved_by_the_next_one(bool however)
    {
        var clinic = await Data.Clinic();
        var (left, own) = (NewName(), NewName());

        await App.Factory.InScopeAsync(clinic.Id, async services => (await SendAsync(services, async inner =>
        {
            await QueueAsync(inner, however, _ =>
            {
                Add(inner, left);
                throw new InvalidOperationException("example fault");
            });
            await QueueAsync(inner, however, async _ =>
            {
                Add(inner, own);
                await SaveAsync(inner);
            });
            return Result.Success();
        })).ShouldSucceed());

        (await ClinicsOfAsync(left)).ShouldBeEmpty();
        (await ClinicsOfAsync(own)).ShouldBe([clinic.Id]);
    }
}
