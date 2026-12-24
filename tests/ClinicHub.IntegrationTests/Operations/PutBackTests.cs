using ClinicHub.Application.Common.Abstractions;
using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Catalog.Categories;
using ClinicHub.Domain.Catalog;
using ClinicHub.IntegrationTests.Harness.Assertions;
using ClinicHub.IntegrationTests.Harness.Builders;
using ClinicHub.IntegrationTests.Harness.Hosting;
using ClinicHub.IntegrationTests.Operations.TestHost;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Shouldly;

namespace ClinicHub.IntegrationTests.Operations;

/// <summary>
/// The rows an outer command had loaded, after something inside it changed them and failed: they have the values of before, and the outer
/// one's next save writes its own change and nothing else (architecture § 4, transactions).
/// </summary>
[Collection(OperationsCollection2.Name)]
[Trait("Area", "operations")]
public class PutBackTests(OperationsAppFixture app) : IntegrationTest(app)
{
    private static readonly Result Refused = Result.Failure(CommonErrors.Conflict);

    /// <summary>What fails inside: a command or a read, before or after it saved.</summary>
    public static readonly TheoryData<bool, bool> Insides = new() { { false, false }, { false, true }, { true, false }, { true, true } };

    private static string NewName() => Unique.Name("Row", "صف");

    private static IAppDbContext Db(IServiceProvider services) => services.Get<IAppDbContext>();

    private static Task<Result> SendAsync(IServiceProvider services, Func<IServiceProvider, Task<Result>> work) => services.Get<ISender>().Send(new ExampleCommand(work));

    /// <summary>Changes what is loaded, saves it or not, and fails.</summary>
    private static async Task FailInsideAsync(IServiceProvider outer, bool isRead, bool saves, Action<IAppDbContext> change)
    {
        async Task ChangeAsync(IServiceProvider services)
        {
            change(Db(services));
            if (saves)
                await Db(services).SaveChangesAsync();
        }

        if (isRead)
        {
            await Should.ThrowAsync<InvalidOperationException>(() => outer.Get<ITransactionRunner>().ReadAsync<int>(async _ =>
            {
                await ChangeAsync(outer);
                throw new InvalidOperationException("example fault");
            }));
            return;
        }
        (await SendAsync(outer, async inner =>
        {
            await ChangeAsync(inner);
            return Refused;
        })).IsSuccess.ShouldBeFalse();
    }

    private Task InOneCommandAsync(int clinicId, Func<IServiceProvider, Task> work) =>
        App.Factory.InScopeAsync(clinicId, async services => (await SendAsync(services, async outer =>
        {
            await work(outer);
            return Result.Success();
        })).ShouldSucceed());

    private static Task<Drug> DrugAsync(IAppDbContext db, int id) => db.Drugs.SingleAsync(d => d.Id == id);

    private static Task<Protocol> ProtocolAsync(IAppDbContext db, int id) => db.Protocols.Include(p => p.Items).ThenInclude(i => i.Drug).SingleAsync(p => p.Id == id);

    /// <summary>As it is in the table, on a connection of its own.</summary>
    private Task<Drug> SavedDrugAsync(int id) =>
        App.QueryDbAsync(db => db.Drugs.IgnoreQueryFilters().AsNoTracking().SingleAsync(d => d.Id == id));

    private Task<Protocol> SavedProtocolAsync(int id) =>
        App.QueryDbAsync(db => db.Protocols.IgnoreQueryFilters().AsNoTracking().Include(p => p.Items).SingleAsync(p => p.Id == id));

    private static List<int> DrugIdsOf(Protocol protocol) => protocol.Items.OrderBy(i => i.Order).Select(i => i.DrugId).ToList();

    [Theory]
    [Trait("Case", "REQ-101")]
    [MemberData(nameof(Insides))]
    public async Task A_drug_changed_inside_keeps_its_default_dosing_at_the_outer_ones_save(bool isRead, bool saves)
    {
        var clinic = await Data.Clinic();
        var drug = await Data.Drug(clinic).WithDosing(Dosings.Taper("left", 4, 2));
        var description = NewName();

        await InOneCommandAsync(clinic.Id, async outer =>
        {
            var loaded = await DrugAsync(Db(outer), drug.Id);
            await FailInsideAsync(outer, isRead, saves, _ => loaded.Name = NewName());
            loaded.Name.ShouldBe(drug.Name);
            loaded.DefaultDosing.ShouldBeEquivalentTo(Dosings.Taper("left", 4, 2));
            loaded.Description = description;
            await Db(outer).SaveChangesAsync();
        });

        var saved = await SavedDrugAsync(drug.Id);
        saved.Name.ShouldBe(drug.Name);
        saved.Description.ShouldBe(description);
        saved.DefaultDosing.ShouldBeEquivalentTo(Dosings.Taper("left", 4, 2));
    }

    [Theory]
    [Trait("Case", "REQ-101")]
    [MemberData(nameof(Insides))]
    public async Task A_protocol_changed_inside_keeps_its_lines_at_the_outer_ones_save(bool isRead, bool saves)
    {
        var clinic = await Data.Clinic();
        var (first, second) = (await Data.Drug(clinic), await Data.Drug(clinic));
        var protocol = await Data.Protocol(clinic).With(first, Dosings.Drops(2)).With(second);
        var name = NewName();

        await InOneCommandAsync(clinic.Id, async outer =>
        {
            var loaded = await ProtocolAsync(Db(outer), protocol.Id);
            await FailInsideAsync(outer, isRead, saves, _ => loaded.Name = NewName());
            loaded.Name.ShouldBe(protocol.Name);
            DrugIdsOf(loaded).ShouldBe([first.Id, second.Id]);
            loaded.Name = name;
            await Db(outer).SaveChangesAsync();
        });

        var saved = await SavedProtocolAsync(protocol.Id);
        saved.Name.ShouldBe(name);
        DrugIdsOf(saved).ShouldBe([first.Id, second.Id]);
        saved.Items.Single(i => i.DrugId == first.Id).Dosing.ShouldBeEquivalentTo(Dosings.Drops(2));
    }

    [Theory]
    [Trait("Case", "REQ-102")]
    [MemberData(nameof(Insides))]
    public async Task A_protocol_deleted_inside_is_there_again_with_its_lines(bool isRead, bool saves)
    {
        var clinic = await Data.Clinic();
        var (first, second) = (await Data.Drug(clinic), await Data.Drug(clinic));
        var protocol = await Data.Protocol(clinic).With(first, Dosings.Drops(2)).With(second);
        var name = NewName();

        await InOneCommandAsync(clinic.Id, async outer =>
        {
            var loaded = await ProtocolAsync(Db(outer), protocol.Id);
            await FailInsideAsync(outer, isRead, saves, db => db.Protocols.Remove(loaded));
            DrugIdsOf(loaded).ShouldBe([first.Id, second.Id]);
            loaded.Name = name;
            await Db(outer).SaveChangesAsync();
        });

        var saved = await SavedProtocolAsync(protocol.Id);
        saved.Name.ShouldBe(name);
        DrugIdsOf(saved).ShouldBe([first.Id, second.Id]);
        saved.Items.Single(i => i.DrugId == first.Id).Dosing.ShouldBeEquivalentTo(Dosings.Drops(2));
    }

    [Theory]
    [Trait("Case", "REQ-102")]
    [MemberData(nameof(Insides))]
    public async Task A_line_deleted_inside_is_in_its_protocol_again(bool isRead, bool saves)
    {
        var clinic = await Data.Clinic();
        var (first, second) = (await Data.Drug(clinic), await Data.Drug(clinic));
        var protocol = await Data.Protocol(clinic).With(first, Dosings.Drops(2)).With(second);

        await InOneCommandAsync(clinic.Id, async outer =>
        {
            var loaded = await ProtocolAsync(Db(outer), protocol.Id);
            var line = loaded.Items.Single(i => i.DrugId == first.Id);
            await FailInsideAsync(outer, isRead, saves, _ => loaded.Items.Remove(line));
            loaded.Items.Count(i => ReferenceEquals(i, line)).ShouldBe(1, "the same object, once");
            DrugIdsOf(loaded).ShouldBe([first.Id, second.Id]);
            line.Order = 9;
            await Db(outer).SaveChangesAsync();
        });

        var saved = await SavedProtocolAsync(protocol.Id);
        DrugIdsOf(saved).ShouldBe([second.Id, first.Id], "the outer one's own change is saved: the first line is the last now");
        saved.Items.Single(i => i.DrugId == first.Id).Dosing.ShouldBeEquivalentTo(Dosings.Drops(2));
    }

    /// <summary>What the deleted drug got just before must not come back with it.</summary>
    [Theory]
    [Trait("Case", "REQ-102")]
    [MemberData(nameof(Insides))]
    public async Task A_drug_that_got_a_dosing_and_was_deleted_inside_comes_back_without_it(bool isRead, bool saves)
    {
        var clinic = await Data.Clinic();
        var (first, second) = (await Data.Drug(clinic), await Data.Drug(clinic).WithDosing(Dosings.Tablets()));
        var protocol = await Data.Protocol(clinic).With(first, Dosings.Drops(2)).With(second);
        var description = NewName();

        await InOneCommandAsync(clinic.Id, async outer =>
        {
            var loaded = await ProtocolAsync(Db(outer), protocol.Id);
            var drug = loaded.Items.Single(i => i.DrugId == first.Id).Drug;
            await FailInsideAsync(outer, isRead, saves, db =>
            {
                drug.DefaultDosing = Dosings.Drops(5);
                db.Protocols.Remove(loaded);
                db.Drugs.Remove(drug);
            });
            drug.DefaultDosing.ShouldBeNull();
            DrugIdsOf(loaded).ShouldBe([first.Id, second.Id]);
            drug.Description = description;
            await Db(outer).SaveChangesAsync();
        });

        var saved = await SavedDrugAsync(first.Id);
        saved.Description.ShouldBe(description);
        saved.DefaultDosing.ShouldBeNull();
        DrugIdsOf(await SavedProtocolAsync(protocol.Id)).ShouldBe([first.Id, second.Id]);
    }

    /// <summary>
    /// The drug's own category was never loaded, so only its number says which it was; the other one is met inside. By the category, or by
    /// its number once all are loaded.
    /// </summary>
    [Theory]
    [Trait("Case", "REQ-104")]
    [MemberData(nameof(Pointings))]
    public async Task A_drug_moved_to_another_category_inside_is_in_its_own_again_and_still_its_lines_drug(bool byReference, bool isRead, bool saves)
    {
        var clinic = await Data.Clinic();
        var (drug, second) = (await Data.Drug(clinic).WithDosing(Dosings.Taper("both", 4, 2)), await Data.Drug(clinic));
        var protocol = await Data.Protocol(clinic).With(drug, Dosings.Drops(2)).With(second);
        var other = await App.QueryDbAsync(db => db.Categories.Where(c => c.Id != CategoryIds.Eye).Select(c => c.Id).FirstAsync());
        var description = NewName();

        await InOneCommandAsync(clinic.Id, async outer =>
        {
            var line = (await ProtocolAsync(Db(outer), protocol.Id)).Items.Single(i => i.DrugId == drug.Id);
            var loaded = line.Drug;
            await FailInsideAsync(outer, isRead, saves, db =>
            {
                if (byReference)
                {
                    loaded.Category = db.Categories.Single(c => c.Id == other);
                    loaded.SubCategory = null;
                }
                else
                {
                    _ = db.Categories.Include(c => c.SubCategories).ToList();
                    loaded.CategoryId = other;
                }
                loaded.SubCategoryId = null;
            });
            loaded.CategoryId.ShouldBe(CategoryIds.Eye);
            loaded.SubCategoryId.ShouldBe(SubCategoryIds.Glaucoma);
            line.Drug.ShouldBeSameAs(loaded);
            loaded.ProtocolItems.ShouldBe([line]);
            loaded.Description = description;
            await Db(outer).SaveChangesAsync();
        });

        var saved = await SavedDrugAsync(drug.Id);
        (saved.CategoryId, saved.SubCategoryId, saved.Description).ShouldBe((CategoryIds.Eye, SubCategoryIds.Glaucoma, description));
        saved.DefaultDosing.ShouldBeEquivalentTo(Dosings.Taper("both", 4, 2));
    }

    public enum DosingChange { OneValue, AnotherOne, Emptied }

    public static TheoryData<DosingChange, bool, bool> DosingChanges => Each(Enum.GetValues<DosingChange>());

    public static TheoryData<bool, bool, bool> Pointings => Each([false, true]);

    /// <summary>Each of them with each way of failing inside.</summary>
    private static TheoryData<T, bool, bool> Each<T>(T[] ones)
    {
        var rows = new TheoryData<T, bool, bool>();
        foreach (var one in ones)
        {
            foreach (var isRead in new[] { false, true })
            {
                rows.Add(one, isRead, false);
                rows.Add(one, isRead, true);
            }
        }
        return rows;
    }

    [Theory]
    [Trait("Case", "REQ-103")]
    [MemberData(nameof(DosingChanges))]
    public async Task A_dosing_changed_inside_has_its_values_again(DosingChange change, bool isRead, bool saves)
    {
        var clinic = await Data.Clinic();
        var drug = await Data.Drug(clinic).WithDosing(Dosings.Drops(2));
        var description = NewName();

        await InOneCommandAsync(clinic.Id, async outer =>
        {
            var loaded = await DrugAsync(Db(outer), drug.Id);
            await FailInsideAsync(outer, isRead, saves, _ =>
            {
                switch (change)
                {
                    case DosingChange.OneValue: loaded.DefaultDosing.DoseAmount = 7; break;
                    case DosingChange.AnotherOne: loaded.DefaultDosing = Dosings.Tablets(3); break;
                    case DosingChange.Emptied: loaded.DefaultDosing = null; break;
                }
            });
            loaded.DefaultDosing.ShouldBeEquivalentTo(Dosings.Drops(2));
            loaded.Description = description;
            await Db(outer).SaveChangesAsync();
        });

        var saved = await SavedDrugAsync(drug.Id);
        saved.Description.ShouldBe(description);
        saved.DefaultDosing.ShouldBeEquivalentTo(Dosings.Drops(2));
    }

    /// <summary>By its reference or by its key only: either could win over the other when the old one comes back.</summary>
    [Theory]
    [Trait("Case", "REQ-104")]
    [MemberData(nameof(Pointings))]
    public async Task A_line_pointed_to_another_drug_inside_points_to_its_own_again(bool byReference, bool isRead, bool saves)
    {
        var clinic = await Data.Clinic();
        var (own, other) = (await Data.Drug(clinic), await Data.Drug(clinic));
        var protocol = await Data.Protocol(clinic).With(own, Dosings.Drops(2));

        await InOneCommandAsync(clinic.Id, async outer =>
        {
            var loaded = await ProtocolAsync(Db(outer), protocol.Id);
            var otherDrug = await DrugAsync(Db(outer), other.Id);
            var line = loaded.Items.Single();
            await FailInsideAsync(outer, isRead, saves, _ =>
            {
                if (byReference)
                    line.Drug = otherDrug;
                else
                    line.DrugId = other.Id;
            });
            line.DrugId.ShouldBe(own.Id);
            line.Drug.Id.ShouldBe(own.Id);
            line.Order = 9;
            await Db(outer).SaveChangesAsync();
        });

        var saved = (await SavedProtocolAsync(protocol.Id)).Items.Single();
        saved.DrugId.ShouldBe(own.Id);
        saved.Order.ShouldBe(9);
        saved.Dosing.ShouldBeEquivalentTo(Dosings.Drops(2));
    }

    [Theory]
    [Trait("Case", "REQ-105")]
    [InlineData(false, false)]
    [InlineData(false, true)]
    [InlineData(true, false)]
    [InlineData(true, true)]
    public async Task A_list_changed_in_place_two_commands_deep_is_the_outer_ones_again(bool changedBefore, bool saves)
    {
        var clinic = await Data.Clinic();
        var drug = await Data.Drug(clinic).WithDosing(Dosings.Taper("both", 4, 2));
        var description = NewName();

        await InOneCommandAsync(clinic.Id, async outer =>
        {
            var loaded = await DrugAsync(Db(outer), drug.Id);
            (await SendAsync(outer, async middle =>
            {
                // Not changed yet, all three have the same list to go back to
                if (changedBefore)
                    loaded.DefaultDosing.TaperSteps[0].FrequencyValue = 6;
                if (saves)
                    await Db(middle).SaveChangesAsync();
                await FailInsideAsync(middle, isRead: false, saves, _ => loaded.DefaultDosing.TaperSteps[0].FrequencyValue = 8);
                loaded.DefaultDosing.ShouldBeEquivalentTo(Dosings.Taper("both", changedBefore ? 6 : 4, 2), "the middle one's");
                // In place on what came back
                loaded.DefaultDosing.TaperSteps[1].FrequencyValue = 5;
                if (saves)
                    await Db(middle).SaveChangesAsync();
                return Refused;
            })).IsSuccess.ShouldBeFalse();
            loaded.DefaultDosing.ShouldBeEquivalentTo(Dosings.Taper("both", 4, 2), "the outer one's");
            loaded.Description = description;
            await Db(outer).SaveChangesAsync();
        });

        var saved = await SavedDrugAsync(drug.Id);
        saved.Description.ShouldBe(description);
        saved.DefaultDosing.ShouldBeEquivalentTo(Dosings.Taper("both", 4, 2));
    }

    [Theory]
    [Trait("Case", "REQ-106")]
    [MemberData(nameof(Insides))]
    public async Task One_dosing_object_held_by_a_drug_and_a_line_stops_nothing_inside(bool isRead, bool saves)
    {
        var clinic = await Data.Clinic();
        var drug = await Data.Drug(clinic).WithDosing(Dosings.Drops(2));
        var protocol = await Data.Protocol(clinic).With(drug);
        var name = NewName();

        await InOneCommandAsync(clinic.Id, async outer =>
        {
            var loaded = await ProtocolAsync(Db(outer), protocol.Id);
            var line = loaded.Items.Single();
            line.Dosing = line.Drug.DefaultDosing;
            await Db(outer).SaveChangesAsync();
            await FailInsideAsync(outer, isRead, saves, _ => loaded.Name = NewName());
            loaded.Name = name;
            await Db(outer).SaveChangesAsync();
        });

        var saved = await SavedProtocolAsync(protocol.Id);
        saved.Name.ShouldBe(name);
        saved.Items.Single().Dosing.ShouldBeEquivalentTo(Dosings.Drops(2));
        (await SavedDrugAsync(drug.Id)).DefaultDosing.ShouldBeEquivalentTo(Dosings.Drops(2));
    }

    [Theory]
    [Trait("Case", "REQ-107")]
    [InlineData(false)]
    [InlineData(true)]
    public async Task A_row_that_waits_from_another_clinic_is_refused_inside_and_lands_nowhere(bool isRead)
    {
        var (own, other) = (await Data.Clinic(), await Data.Clinic());
        var name = NewName();
        var ran = false;

        var refused = await Should.ThrowAsync<InvalidOperationException>(() => InOneCommandAsync(own.Id, async outer =>
        {
            Db(outer).Protocols.Add(new Protocol { Name = name });
            using (outer.Get<IClinicScope>().Use(other.Id))
                await InsideAsync(outer, isRead, () => ran = true);
        }));

        refused.Message.ShouldNotBeNullOrWhiteSpace();
        ran.ShouldBeFalse("nothing inside it began");
        (await App.QueryDbAsync(db => db.Protocols.IgnoreQueryFilters().CountAsync(p => p.Name == name))).ShouldBe(0);
    }

    /// <summary>A row the context knew as an old one, and that is then marked as new.</summary>
    [Fact]
    [Trait("Case", "REQ-107")]
    public async Task A_row_marked_as_new_in_another_clinic_is_refused_inside_too()
    {
        var (own, other) = (await Data.Clinic(), await Data.Clinic());
        var name = NewName();
        var ran = false;

        await Should.ThrowAsync<InvalidOperationException>(() => InOneCommandAsync(own.Id, async outer =>
        {
            var entry = ((DbContext)Db(outer)).Entry(new Protocol { Name = name });
            entry.State = EntityState.Unchanged;
            entry.State = EntityState.Added;
            using (outer.Get<IClinicScope>().Use(other.Id))
                await InsideAsync(outer, isRead: false, () => ran = true);
        }));

        ran.ShouldBeFalse("nothing inside it began");
        (await App.QueryDbAsync(db => db.Protocols.IgnoreQueryFilters().CountAsync(p => p.Name == name))).ShouldBe(0);
    }

    [Theory]
    [Trait("Case", "REQ-107")]
    [InlineData(false)]
    [InlineData(true)]
    public async Task A_row_saved_before_the_clinic_changes_stays_in_its_own(bool isRead)
    {
        var (own, other) = (await Data.Clinic(), await Data.Clinic());
        var name = NewName();
        var ran = false;

        await InOneCommandAsync(own.Id, async outer =>
        {
            Db(outer).Protocols.Add(new Protocol { Name = name });
            await Db(outer).SaveChangesAsync();
            using (outer.Get<IClinicScope>().Use(other.Id))
                await InsideAsync(outer, isRead, () => ran = true);
        });

        ran.ShouldBeTrue();
        (await App.QueryDbAsync(db => db.Protocols.IgnoreQueryFilters().Where(p => p.Name == name).Select(p => p.ClinicId).ToListAsync())).ShouldBe([own.Id]);
    }

    /// <summary>What an inner one emptied can't be put back: better nothing saved than a save that forgets a change.</summary>
    [Fact]
    [Trait("Case", "REQ-110")]
    public async Task After_an_inner_command_that_emptied_the_context_the_outer_one_saves_nothing_and_the_next_command_does()
    {
        var clinic = await Data.Clinic();
        var drug = await Data.Drug(clinic);
        var (lost, own) = (NewName(), NewName());

        await App.Factory.InScopeAsync(clinic.Id, async services =>
        {
            await Should.ThrowAsync<InvalidOperationException>(() => SendAsync(services, async outer =>
            {
                var loaded = await DrugAsync(Db(outer), drug.Id);
                await FailInsideAsync(outer, isRead: false, saves: false, db => ((DbContext)db).ChangeTracker.Clear());
                loaded.Description = lost;
                // Every one, not only the first
                await Should.ThrowAsync<InvalidOperationException>(() => Db(outer).SaveChangesAsync());
                await Db(outer).SaveChangesAsync();
                return Result.Success();
            }));
            (await SavedDrugAsync(drug.Id)).Description.ShouldBe(drug.Description);

            (await SendAsync(services, async next =>
            {
                (await DrugAsync(Db(next), drug.Id)).Description = own;
                await Db(next).SaveChangesAsync();
                return Result.Success();
            })).ShouldSucceed();
        });

        (await SavedDrugAsync(drug.Id)).Description.ShouldBe(own);
    }

    [Fact]
    [Trait("Case", "REQ-110")]
    public async Task After_such_an_inner_command_an_outer_one_that_saves_no_more_ends_well_and_the_next_command_saves()
    {
        var clinic = await Data.Clinic();
        var drug = await Data.Drug(clinic);
        var own = NewName();

        await App.Factory.InScopeAsync(clinic.Id, async services =>
        {
            (await SendAsync(services, async outer =>
            {
                await DrugAsync(Db(outer), drug.Id);
                await FailInsideAsync(outer, isRead: false, saves: false, db => ((DbContext)db).ChangeTracker.Clear());
                return Result.Success();
            })).ShouldSucceed();

            // No command: what saves here has nobody who empties the context first
            (await DrugAsync(Db(services), drug.Id)).Description = own;
            await Db(services).SaveChangesAsync();
        });

        (await SavedDrugAsync(drug.Id)).Description.ShouldBe(own);
    }

    /// <summary>
    /// The inner one tells the context not to look for changes, so what it hung on a loaded row is unknown to it and stays: only the last
    /// look at the rows sees that. Nothing in the application does this; it is the one way found that leaves something without a fault.
    /// </summary>
    [Theory]
    [Trait("Case", "REQ-115")]
    [InlineData(false, false)]
    [InlineData(false, true)]
    [InlineData(true, false)]
    [InlineData(true, true)]
    public async Task What_an_inner_one_hung_on_a_loaded_row_unseen_is_never_saved_by_the_outer_one(bool isRead, bool isReference)
    {
        var clinic = await Data.Clinic();
        var (first, second) = (await Data.Drug(clinic), await Data.Drug(clinic));
        var protocol = await Data.Protocol(clinic).With(first);
        var own = (await SavedDrugAsync(first.Id)).SubCategoryId;
        var subCategory = await App.QueryDbAsync(db => db.SubCategories.AsNoTracking().FirstAsync(s => s.Id != own));
        var name = NewName();

        await InOneCommandAsync(clinic.Id, async outer =>
        {
            var tracker = ((DbContext)Db(outer)).ChangeTracker;
            var loaded = await ProtocolAsync(Db(outer), protocol.Id);
            var other = await Db(outer).SubCategories.SingleAsync(s => s.Id == subCategory.Id);
            var drug = loaded.Items.Single().Drug;
            drug.SubCategory.ShouldBeNull("its own one isn't loaded");
            await FailInsideAsync(outer, isRead, saves: false, _ =>
            {
                tracker.AutoDetectChangesEnabled = false;
                if (isReference)
                    drug.SubCategory = other;
                else
                    loaded.Items.Add(new ProtocolItem { DrugId = second.Id, Order = 2 });
            });
            tracker.AutoDetectChangesEnabled = true;
            loaded.Name = name;
            await ShouldRefuseEverySaveAsync(outer);
        });

        var saved = await SavedProtocolAsync(protocol.Id);
        saved.Name.ShouldBe(protocol.Name);
        DrugIdsOf(saved).ShouldBe([first.Id]);
        (await SavedDrugAsync(first.Id)).SubCategoryId.ShouldBe(own);
    }

    /// <summary>The other way round: what is missing from a list would be deleted by the next save that looks for changes.</summary>
    [Theory]
    [Trait("Case", "REQ-115")]
    [InlineData(false)]
    [InlineData(true)]
    public async Task A_line_an_inner_one_took_out_of_its_list_unseen_is_not_deleted_by_the_outer_one(bool isRead)
    {
        var clinic = await Data.Clinic();
        var (first, second) = (await Data.Drug(clinic), await Data.Drug(clinic));
        var protocol = await Data.Protocol(clinic).With(first).With(second);

        await InOneCommandAsync(clinic.Id, async outer =>
        {
            var tracker = ((DbContext)Db(outer)).ChangeTracker;
            var loaded = await ProtocolAsync(Db(outer), protocol.Id);
            await FailInsideAsync(outer, isRead, saves: false, _ =>
            {
                tracker.AutoDetectChangesEnabled = false;
                loaded.Items.RemoveAt(0);
            });
            tracker.AutoDetectChangesEnabled = true;
            await ShouldRefuseEverySaveAsync(outer);
        });

        DrugIdsOf(await SavedProtocolAsync(protocol.Id)).ShouldBe([first.Id, second.Id]);
    }

    public enum Fault { AnotherValue, MarkedAsChanged, RowGone, RowMore }

    /// <summary>
    /// Stands for a fault nobody knows yet: the test itself disturbs the rows while they are put back. Whatever is left different, no later
    /// save may write it, or lose what the outer one changes.
    /// </summary>
    [Theory]
    [Trait("Case", "REQ-116")]
    [InlineData(Fault.AnotherValue, false)]
    [InlineData(Fault.AnotherValue, true)]
    [InlineData(Fault.MarkedAsChanged, false)]
    [InlineData(Fault.MarkedAsChanged, true)]
    [InlineData(Fault.RowGone, false)]
    [InlineData(Fault.RowGone, true)]
    [InlineData(Fault.RowMore, false)]
    [InlineData(Fault.RowMore, true)]
    public async Task When_the_rows_are_not_as_before_after_all_every_later_save_is_refused(Fault fault, bool isRead)
    {
        var clinic = await Data.Clinic();
        var drug = await Data.Drug(clinic);
        var left = NewName();
        var disturbed = false;

        await InOneCommandAsync(clinic.Id, async outer =>
        {
            var db = (DbContext)Db(outer);
            var loaded = await DrugAsync(Db(outer), drug.Id);
            await FailInsideAsync(outer, isRead, saves: false, _ =>
            {
                loaded.Name = NewName();
                // From here on only the put-back changes a state
                db.ChangeTracker.DetectChanges();
                db.ChangeTracker.StateChanged += (_, changed) =>
                {
                    if (changed.Entry.Entity != loaded || changed.NewState != EntityState.Unchanged)
                        return;
                    if (fault == Fault.AnotherValue)
                        loaded.Description = left;
                    else if (fault == Fault.MarkedAsChanged)
                        changed.Entry.State = EntityState.Modified;
                    else if (fault == Fault.RowGone)
                        changed.Entry.State = EntityState.Detached;
                    else if (!disturbed)
                        db.Add(new Protocol { Name = left });
                    disturbed = true;
                };
                // Put in again it is a new entry to the context, and says so here
                db.ChangeTracker.Tracked += (_, tracked) =>
                {
                    if (tracked.Entry.Entity == loaded && fault == Fault.RowGone)
                        tracked.Entry.State = EntityState.Detached;
                };
            });
            disturbed.ShouldBeTrue("the test did disturb it");
            loaded.ActiveIngredients = left;
            await ShouldRefuseEverySaveAsync(outer);
        });

        var saved = await SavedDrugAsync(drug.Id);
        (saved.Name, saved.ActiveIngredients, saved.Description).ShouldBe((drug.Name, drug.ActiveIngredients, drug.Description));
        (await App.QueryDbAsync(db => db.Protocols.IgnoreQueryFilters().CountAsync(p => p.Name == left))).ShouldBe(0);
    }

    /// <summary>Not only the first one, and it says why.</summary>
    private static async Task ShouldRefuseEverySaveAsync(IServiceProvider services)
    {
        for (var i = 0; i < 2; i++)
            (await Should.ThrowAsync<InvalidOperationException>(() => Db(services).SaveChangesAsync())).Message.ShouldContain("couldn't be taken back");
    }

    /// <summary>Outside a transaction: the caller may go on, with nothing of what the read left.</summary>
    [Fact]
    [Trait("Case", "REQ-110")]
    public async Task A_read_outside_a_transaction_that_emptied_the_context_and_failed_leaves_nothing_to_be_saved()
    {
        var clinic = await Data.Clinic();
        var drug = await Data.Drug(clinic);
        var (left, own) = (NewName(), NewName());

        await App.Factory.InScopeAsync(clinic.Id, async services =>
        {
            await DrugAsync(Db(services), drug.Id);
            await FailInsideAsync(services, isRead: true, saves: false, db =>
            {
                ((DbContext)db).ChangeTracker.Clear();
                db.Protocols.Add(new Protocol { Name = left });
            });
            (await DrugAsync(Db(services), drug.Id)).Description = own;
            await Db(services).SaveChangesAsync();
        });

        (await App.QueryDbAsync(db => db.Protocols.IgnoreQueryFilters().CountAsync(p => p.Name == left))).ShouldBe(0);
        (await SavedDrugAsync(drug.Id)).Description.ShouldBe(own);
    }

    /// <summary>What waits, and what the read loads of it: a drug its category, a line its drug or its protocol alone.</summary>
    public enum Waiting { Drug, Line, LineByItsProtocol }

    /// <summary>Outside a transaction nothing saves the row before the read. What the read loaded goes away again, and with it the waiting row's tie to it.</summary>
    [Theory]
    [Trait("Case", "REQ-111")]
    [InlineData(Waiting.Drug, true)]
    [InlineData(Waiting.Line, true)]
    [InlineData(Waiting.LineByItsProtocol, false)]
    public async Task A_row_that_waits_and_points_to_what_a_failed_read_loaded_is_never_lost_in_silence(Waiting waiting, bool isCutOff)
    {
        await WithARowThatWaitsAsync(waiting, async (services, loadAsync, isSavedAsync) =>
        {
            await Should.ThrowAsync<InvalidOperationException>(() => services.Get<ITransactionRunner>().ReadAsync<int>(async _ =>
            {
                await loadAsync();
                throw new InvalidOperationException("example fault");
            }));
            if (!isCutOff)
            {
                await Db(services).SaveChangesAsync();
                (await isSavedAsync()).ShouldBeTrue();
                return;
            }
            var refused = await Should.ThrowAsync<InvalidOperationException>(() => Db(services).SaveChangesAsync());
            refused.Message.ShouldContain("couldn't be taken back");
            (await isSavedAsync()).ShouldBeFalse();
        });
    }

    [Theory]
    [Trait("Case", "REQ-111")]
    [InlineData(Waiting.Drug, false)]
    [InlineData(Waiting.Drug, true)]
    [InlineData(Waiting.Line, false)]
    [InlineData(Waiting.Line, true)]
    [InlineData(Waiting.LineByItsProtocol, false)]
    public async Task A_row_that_waits_is_saved_after_a_read_that_goes_well_or_that_fails_with_nothing_loaded(Waiting waiting, bool fails)
    {
        await WithARowThatWaitsAsync(waiting, async (services, loadAsync, isSavedAsync) =>
        {
            var read = services.Get<ITransactionRunner>();
            if (fails)
                await Should.ThrowAsync<InvalidOperationException>(() => read.ReadAsync<int>(_ => throw new InvalidOperationException("example fault")));
            else
                await read.ReadAsync(async _ =>
                {
                    await loadAsync();
                    return 0;
                });
            await Db(services).SaveChangesAsync();
            (await isSavedAsync()).ShouldBeTrue();
        });
    }

    /// <summary>A new drug or a new line that points to rows not loaded yet; in no command, so nothing has saved it.</summary>
    private async Task WithARowThatWaitsAsync(Waiting waiting, Func<IServiceProvider, Func<Task>, Func<Task<bool>>, Task> work)
    {
        var clinic = await Data.Clinic();
        var (first, second) = (await Data.Drug(clinic), await Data.Drug(clinic));
        var protocol = await Data.Protocol(clinic).With(first);
        var name = NewName();

        await App.Factory.InScopeAsync(clinic.Id, async services =>
        {
            var db = Db(services);
            if (waiting == Waiting.Drug)
            {
                db.Drugs.Add(new Drug { Name = name, CategoryId = CategoryIds.Eye });
                await work(services, () => db.Categories.SingleAsync(c => c.Id == CategoryIds.Eye),
                    () => App.QueryDbAsync(other => other.Drugs.IgnoreQueryFilters().AnyAsync(d => d.Name == name)));
                return;
            }
            db.ProtocolItems.Add(new ProtocolItem { ProtocolId = protocol.Id, DrugId = second.Id, Order = 5 });
            await work(services, () => waiting == Waiting.Line ? db.Drugs.SingleAsync(d => d.Id == second.Id) : db.Protocols.SingleAsync(p => p.Id == protocol.Id),
                () => App.QueryDbAsync(other => other.ProtocolItems.IgnoreQueryFilters().AnyAsync(i => i.ProtocolId == protocol.Id && i.DrugId == second.Id)));
        });
    }

    private static async Task InsideAsync(IServiceProvider outer, bool isRead, Action work)
    {
        if (isRead)
        {
            await outer.Get<ITransactionRunner>().ReadAsync(_ =>
            {
                work();
                return Task.FromResult(0);
            });
            return;
        }
        (await SendAsync(outer, _ =>
        {
            work();
            return Task.FromResult(Result.Success());
        })).ShouldSucceed();
    }
}
