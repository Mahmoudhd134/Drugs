using ClinicHub.Application.Common.Access;
using ClinicHub.Application.Features.Access.Authorization;
using ClinicHub.Application.Features.Access.Contract;
using ClinicHub.UnitTests.TestSupport;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Shouldly;

namespace ClinicHub.UnitTests.Access.Authorization;

/// <summary><see cref="IActCheck"/> (foundation tech § Acts): who may do an act, and the first reason why not.</summary>
[Trait("Area", "access")]
public class ActCheckTests
{
    private const string Reads = Permissions.Visits.Read;
    private const string AllDoctors = Permissions.Visits.AllDoctors;

    private static readonly ActAnswer Yes = new(ActVerdict.Yes);
    private static readonly ActAnswer YesOwnOnly = new(ActVerdict.YesOwnOnly);

    private static ActAnswer No(ActRefusal refusal) => new(ActVerdict.No, refusal);

    private static Act ActOf(ActWho who, OwnOnly own = null) => new() { Who = who, Feature = Feature.Base, Part = Part.DayList, Own = own };

    private static Task<ActAnswer> AskAsync(ClinicInMemory clinic, Act act) => clinic.AskAsync<IActCheck, ActAnswer>(check => check.CheckAsync(act));

    [Fact]
    [Trait("Case", "ACT-040")]
    public async Task An_act_of_one_permission_is_for_whoever_holds_it()
    {
        var act = ActOf(new ActWho.Holds(Permissions.Bookings.Edit));

        (await AskAsync(new ClinicInMemory { Holds = [Permissions.Bookings.Edit] }, act)).ShouldBe(Yes);
        (await AskAsync(new ClinicInMemory { Holds = [Permissions.Bookings.DayList] }, act)).ShouldBe(No(ActRefusal.Permission));
    }

    [Fact]
    [Trait("Case", "ACT-041")]
    public async Task An_act_of_one_of_several_permissions_needs_any_of_them()
    {
        var act = ActOf(new ActWho.HoldsAny(Permissions.Files.Upload, Permissions.Files.Read));

        (await AskAsync(new ClinicInMemory { Holds = [Permissions.Files.Upload] }, act)).ShouldBe(Yes);
        (await AskAsync(new ClinicInMemory { Holds = [Permissions.Files.Read] }, act)).ShouldBe(Yes);
        (await AskAsync(new ClinicInMemory { Holds = [Permissions.Patients.List] }, act)).ShouldBe(No(ActRefusal.Permission));
    }

    [Fact]
    [Trait("Case", "ACT-042")]
    public async Task An_act_of_every_staff_member_needs_no_role() =>
        (await AskAsync(new ClinicInMemory { Holds = null }, ActOf(new ActWho.EveryStaffMember()))).ShouldBe(Yes);

    [Fact]
    [Trait("Case", "ACT-043")]
    public async Task An_act_of_the_owner_as_owner_is_given_by_no_permission()
    {
        var act = ActOf(new ActWho.OwnerAsOwner());

        (await AskAsync(new ClinicInMemory { IsOwner = true }, act)).ShouldBe(Yes);
        (await AskAsync(new ClinicInMemory { Holds = [.. AgreedPermissions.Keys] }, act)).ShouldBe(No(ActRefusal.Permission));
    }

    [Theory]
    [Trait("Case", "ACT-044")]
    [InlineData(PlatformLevel.Operator)]
    [InlineData(PlatformLevel.Administrator)]
    public async Task An_act_of_the_platform_team_is_the_super_admins_at_both_levels_and_no_owners(PlatformLevel from)
    {
        var act = ActOf(new ActWho.PlatformTeam(from));

        (await AskAsync(new ClinicInMemory { Place = Place.Platform }, act)).ShouldBe(Yes, "release is asked about clinics only");
        (await AskAsync(new ClinicInMemory { IsOwner = true }, act)).ShouldBe(No(ActRefusal.Permission));
    }

    [Fact]
    [Trait("Case", "ACT-080")]
    public async Task An_act_the_platform_team_may_do_too_is_theirs_and_the_holders_and_gives_a_member_without_the_key_nothing()
    {
        var act = ActOf(new ActWho.Holds(Permissions.Clinic.Details));
        var theirsToo = act with { PlatformToo = true };
        var team = new ClinicInMemory { Place = Place.Platform, Modules = Closed };

        (await AskAsync(team, theirsToo)).ShouldBe(Yes);
        (await AskAsync(team, theirsToo with { Feature = Feature.Services, WhenClosed = ActKind.New })).ShouldBe(Yes, "whatever the clinic's features");
        (await AskAsync(team, act)).Verdict.ShouldBe(ActVerdict.No, "nobody said they may");

        foreach (var either in new[] { act, theirsToo })
        {
            (await AskAsync(new ClinicInMemory { Holds = [Permissions.Clinic.Details] }, either)).ShouldBe(Yes);
            (await AskAsync(new ClinicInMemory { Holds = [Permissions.Clinic.AccessHistory] }, either)).ShouldBe(No(ActRefusal.Permission));
            (await AskAsync(new ClinicInMemory { Holds = null }, either)).ShouldBe(No(ActRefusal.Permission));
        }
    }

    [Fact]
    [Trait("Case", "ACT-045")]
    public async Task An_act_on_ones_own_is_lifted_by_its_key_which_gives_nothing_alone()
    {
        var act = ActOf(new ActWho.Holds(Reads), new OwnOnly(AllDoctors));

        (await AskAsync(new ClinicInMemory { Holds = [Reads] }, act)).ShouldBe(YesOwnOnly);
        (await AskAsync(new ClinicInMemory { Holds = [Reads, AllDoctors] }, act)).ShouldBe(Yes);
        (await AskAsync(new ClinicInMemory { Holds = [AllDoctors] }, act)).ShouldBe(No(ActRefusal.Permission));
    }

    [Fact]
    [Trait("Case", "ACT-046")]
    public async Task Of_several_reasons_the_first_in_the_order_is_named()
    {
        const Place ordinary = Place.OrdinaryClinic;
        var act = ActOf(new ActWho.Holds(Permissions.Bookings.Edit));

        // Every reason at once, then one less each time
        (await AskAsync(new ClinicInMemory { Suspended = true, StaffStopped = true, Place = ordinary }, act)).ShouldBe(No(ActRefusal.Clinic));
        (await AskAsync(new ClinicInMemory { StaffStopped = true, Place = ordinary }, act)).ShouldBe(No(ActRefusal.Account));
        (await AskAsync(new ClinicInMemory { StaffGone = true, Place = ordinary }, act)).ShouldBe(No(ActRefusal.Account));
        var sold = act with { Feature = Feature.SessionPackages, WhenClosed = ActKind.New };
        (await AskAsync(new ClinicInMemory { Place = ordinary, Modules = Closed }, sold)).ShouldBe(No(ActRefusal.Release));
        (await AskAsync(new ClinicInMemory { Modules = Closed }, sold)).ShouldBe(No(ActRefusal.Feature));
        (await AskAsync(new ClinicInMemory(), sold)).ShouldBe(No(ActRefusal.Permission));
        // A deleted clinic is never called suspended (access tech § API)
        (await AskAsync(new ClinicInMemory { Deleted = true, Suspended = true }, act)).ShouldBe(No(ActRefusal.Account));
    }

    private static void Closed(IServiceCollection services) => services.Replace(ServiceDescriptor.Singleton<IOpenFeatures>(new NothingSoldOpen()));

    private sealed class NothingSoldOpen : IOpenFeatures
    {
        public Task<bool> IsOpenAsync(Feature feature, CancellationToken cancellationToken = default) => Task.FromResult(!feature.IsSold());
    }

    [Fact]
    [Trait("Case", "ACT-053")]
    public async Task A_closed_feature_stops_what_is_new_and_nothing_else()
    {
        var staff = new ClinicInMemory { Holds = [Reads], Modules = Closed };
        foreach (var feature in Enum.GetValues<Feature>().Where(f => f.IsSold()))
        {
            var act = ActOf(new ActWho.Holds(Reads)) with { Feature = feature };
            (await AskAsync(staff, act with { WhenClosed = ActKind.New })).ShouldBe(No(ActRefusal.Feature), $"{feature}");
            (await AskAsync(staff, act with { WhenClosed = ActKind.ReadOld })).ShouldBe(Yes, $"{feature}");
            (await AskAsync(staff, act with { WhenClosed = ActKind.FinishBegun })).ShouldBe(Yes, $"{feature}");
            (await AskAsync(new ClinicInMemory { IsOwner = true, Modules = Closed }, act with { Who = new ActWho.OwnerAsOwner(), WhenClosed = ActKind.New }))
                .ShouldBe(Yes, $"{feature}, the owner as the owner");
        }

        (await AskAsync(staff, ActOf(new ActWho.Holds(Reads)))).ShouldBe(Yes, "the base");
    }

    [Fact]
    [Trait("Case", "ACT-054")]
    public async Task In_no_clinic_or_without_a_part_an_act_is_not_released()
    {
        var act = ActOf(new ActWho.EveryStaffMember());

        (await AskAsync(new ClinicInMemory { Place = Place.Platform }, act)).ShouldBe(No(ActRefusal.Release));
        (await AskAsync(new ClinicInMemory(), act with { Part = null })).ShouldBe(No(ActRefusal.Release));
    }

    [Fact]
    [Trait("Case", "ACT-048")]
    public async Task In_a_trial_clinic_every_feature_is_open_and_every_part_released()
    {
        foreach (var feature in Enum.GetValues<Feature>())
            foreach (var part in Enum.GetValues<Part>())
            {
                var act = new Act { Who = new ActWho.EveryStaffMember(), Feature = feature, Part = part, WhenClosed = ActKind.New };
                (await AskAsync(new ClinicInMemory(), act)).ShouldBe(Yes, $"{feature}, {part}");
            }
    }

    // ---- The system ----

    [Fact]
    [Trait("Case", "ACT-064")]
    public async Task The_system_does_what_an_act_says_it_may_and_nothing_else()
    {
        var system = new ClinicInMemory { IsTheSystem = true };
        var books = ActOf(new ActWho.Holds(Permissions.Bookings.Edit));

        (await AskAsync(system, books with { SystemToo = true })).ShouldBe(Yes);
        (await AskAsync(system, ActOf(new ActWho.TheSystem()))).ShouldBe(Yes);
        foreach (var who in new ActWho[] { books.Who, new ActWho.EveryStaffMember(), new ActWho.OwnerAsOwner(), new ActWho.LinkHolder(), new ActWho.PlatformTeam(PlatformLevel.Operator) })
            (await AskAsync(system, ActOf(who))).ShouldBe(No(ActRefusal.Permission), who.ToString());
        // Its own acts are nobody else's
        foreach (var somebody in new[] { new ClinicInMemory { IsOwner = true }, new ClinicInMemory { Holds = [.. AgreedPermissions.Keys] } })
            (await AskAsync(somebody, ActOf(new ActWho.TheSystem()))).ShouldBe(No(ActRefusal.Permission));
        (await AskAsync(new ClinicInMemory { Place = Place.Platform }, ActOf(new ActWho.TheSystem()))).Verdict.ShouldBe(ActVerdict.No);
    }

    [Fact]
    [Trait("Case", "ACT-064")]
    public async Task The_system_is_asked_for_the_clinic_the_release_and_the_feature_as_anyone()
    {
        var act = ActOf(new ActWho.TheSystem());
        var sold = act with { Feature = Feature.SessionPackages, WhenClosed = ActKind.New };

        (await AskAsync(new ClinicInMemory { IsTheSystem = true, Suspended = true }, act)).ShouldBe(No(ActRefusal.Clinic));
        (await AskAsync(new ClinicInMemory { IsTheSystem = true, Deleted = true }, act)).ShouldBe(No(ActRefusal.Account));
        (await AskAsync(new ClinicInMemory { IsTheSystem = true, Place = Place.OrdinaryClinic }, act)).ShouldBe(No(ActRefusal.Release));
        (await AskAsync(new ClinicInMemory { IsTheSystem = true, Modules = Closed }, sold)).ShouldBe(No(ActRefusal.Feature));
        (await AskAsync(new ClinicInMemory { IsTheSystem = true, Modules = Closed }, sold with { WhenClosed = ActKind.FinishBegun })).ShouldBe(Yes);
        (await AskAsync(new ClinicInMemory { IsTheSystem = true, Place = Place.Platform }, act)).Verdict.ShouldBe(ActVerdict.No, "in no clinic");
    }
}
