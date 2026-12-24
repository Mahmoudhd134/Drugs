using ClinicHub.Application.Common.Access;
using ClinicHub.Application.Common.Messaging;
using ClinicHub.Application.Features.Access.Authorization;
using ClinicHub.Application.Features.Access.Contract;
using MediatR;
using Shouldly;

namespace ClinicHub.UnitTests.Architecture;

/// <summary>
/// Declarations that lack something are refused and named (docs/features/foundation/tech.md § Acts): the real assemblies, then
/// one small example per fault that has that fault only.
/// </summary>
[Trait("Area", "access")]
public class ActDeclarationsTests
{
    private const string Known = "examples.known";
    private const string Lifts = "examples.lifts";
    private const string Sold = "examples.sold";
    private static readonly PermissionDefinition[] Keys = [Key(Known), Key(Lifts), Key(Sold, Feature.Payments)];

    internal static IReadOnlyList<Type> ApplicationTypes { get; } =
        new[] { typeof(Domain.Access.Role), typeof(Application.DependencyInjection), typeof(Infrastructure.DependencyInjection), typeof(Program) }
            .SelectMany(t => t.Assembly.GetTypes()).ToList();

    [Fact]
    [Trait("Case", "ACT-036")]
    [Trait("Case", "ACT-037")]
    [Trait("Case", "ACT-038")]
    public void The_applications_own_declarations_lack_nothing()
    {
        var requests = ActDeclarations.Requests(ApplicationTypes);
        requests.ShouldNotBeEmpty("the check sees them");

        IReadOnlyList<string> problems =
        [
            .. ActDeclarations.OfKeys([.. PermissionCatalog.All]),
            .. ActDeclarations.OfRequests(requests, [.. PermissionCatalog.All], RequestsWithoutAct.All),
        ];

        // Every problem in full: Shouldly would cut the list
        Assert.True(problems.Count == 0, "Declare the act; never add to RequestsWithoutAct, only remove " +
            $"(docs/features/foundation/tech.md § Acts):\n{string.Join('\n', problems)}");
    }

    // ---- Keys ----

    private static PermissionDefinition Key(string key, Feature? feature = Feature.Base) =>
        new(key, "examples", key.Split('.')[0], key.Split('.')[1], []) { Feature = feature, ReadsMedicalContent = false };

    [Fact]
    [Trait("Case", "ACT-030")]
    public void A_key_registered_twice_is_refused_and_named()
    {
        ActDeclarations.OfKeys([Key("bookings.dayList"), Key("bookings.edit"), Key("bookings.dayList")]).ShouldBe(["bookings.dayList: registered twice"]);
        ActDeclarations.OfKeys([Key("bookings.dayList"), Key("bookings.edit")]).ShouldBeEmpty();
    }

    [Fact]
    [Trait("Case", "ACT-031")]
    public void A_key_without_a_feature_is_refused_and_named()
    {
        // As the application registers them: the class says no feature, and one of its keys says its own
        var registered = PermissionCatalog.Build(typeof(WithoutFeature));

        ActDeclarations.OfKeys(registered).ShouldBe(["packages.sell: lacks its feature"]);
        ActDeclarations.OfKeys([Key("packages.sell", (Feature)99)]).ShouldBe(["packages.sell: lacks its feature"]);
    }

    public static class WithoutFeature
    {
        [PermissionModule("examples")]
        public static class Packages
        {
            [MedicalContent(false)] public const string Sell = "packages.sell";
            [PartOf(Feature.SessionPackages), MedicalContent(false)] public const string List = "packages.list";
        }
    }

    [Fact]
    [Trait("Case", "ACT-077")]
    public void A_key_that_does_not_say_whether_it_reads_medical_content_is_refused_and_its_module_is_named() =>
        ActDeclarations.OfKeys(PermissionCatalog.Build(typeof(WithoutMedicalContent)))
            .ShouldBe(["packages.sell: the module examples doesn't say whether it reads medical content"], "those that say yes or no aren't");

    public static class WithoutMedicalContent
    {
        [PermissionModule("examples"), PartOf(Feature.SessionPackages)]
        public static class Packages
        {
            public const string Sell = "packages.sell";
            [MedicalContent(false)] public const string List = "packages.list";
            [MedicalContent(true)] public const string Notes = "packages.notes";
        }
    }

    // ---- Acts ----

    private static Act Whole(ActWho who = null) => new() { Who = who ?? new ActWho.Holds(Known), Feature = Feature.Base, Part = Part.Services };

    private static IReadOnlyList<string> Check<TRequest>(params string[] withoutAct) => ActDeclarations.OfRequests([typeof(TRequest)], Keys, withoutAct);

    private static void ShouldBeRefused<TRequest>(string fault) => Check<TRequest>().ShouldBe([$"{ActDeclarations.Name(typeof(TRequest))}: {fault}"]);

    private record Complete : ICommand, IHasAct { public static Act Act => Whole(); }
    private record CompleteQuery : IQuery<int>, IHasAct { public static Act Act => Whole(new ActWho.HoldsAny(Known, Lifts)) with { Own = new OwnOnly(Lifts), OpensPatientData = true }; }
    private record LinkWithoutPatientData : ICommand, IHasAct { public static Act Act => Whole(new ActWho.LinkHolder()); }

    [Fact]
    [Trait("Case", "ACT-038")]
    public void A_complete_act_is_not_refused()
    {
        Check<Complete>().ShouldBeEmpty();
        Check<CompleteQuery>().ShouldBeEmpty();
        Check<LinkWithoutPatientData>().ShouldBeEmpty();
    }

    private record SoldWithoutKind : ICommand, IHasAct { public static Act Act => Whole() with { Feature = Feature.Payments }; }
    private record SoldWithKind : ICommand, IHasAct { public static Act Act => Whole() with { Feature = Feature.Payments, WhenClosed = ActKind.FinishBegun }; }

    [Fact]
    [Trait("Case", "ACT-032")]
    public void An_act_of_a_sold_feature_without_its_kind_when_closed_is_refused()
    {
        ShouldBeRefused<SoldWithoutKind>("lacks what it is when Payments is closed");
        Check<SoldWithKind>().ShouldBeEmpty();
        Check<Complete>().ShouldBeEmpty("the base is never closed");
    }

    private record WithoutWho : ICommand, IHasAct { public static Act Act => Whole() with { Who = null }; }
    private record WithNobody : ICommand, IHasAct { public static Act Act => Whole(new ActWho.HoldsAny()); }
    private record WithoutItsFeature : ICommand, IHasAct { public static Act Act => Whole() with { Feature = null }; }
    private record WithoutPart : ICommand, IHasAct { public static Act Act => Whole() with { Part = null }; }
    private record WithoutLift : ICommand, IHasAct { public static Act Act => Whole() with { Own = new OwnOnly(null) }; }
    private record WithoutValue : ICommand, IHasAct { public static Act Act => null; }

    [Fact]
    [Trait("Case", "ACT-033")]
    public void An_act_that_lacks_who_feature_part_or_what_lifts_its_limit_is_refused()
    {
        ShouldBeRefused<WithoutWho>("lacks who may do it");
        ShouldBeRefused<WithNobody>("lacks who may do it");
        ShouldBeRefused<WithoutItsFeature>("lacks its feature");
        ShouldBeRefused<WithoutPart>("lacks its part of the screens");
        ShouldBeRefused<WithoutLift>("is limited to one's own and lacks the key that lifts it");
        ShouldBeRefused<WithoutValue>("lacks a public static Act with a value");
    }

    private record UnknownKey : ICommand, IHasAct { public static Act Act => Whole(new ActWho.Holds("examples.nobodys")); }
    private record UnknownKeyAmongSeveral : ICommand, IHasAct { public static Act Act => Whole(new ActWho.HoldsAny(Known, "examples.nobodys")); }
    private record UnknownLift : ICommand, IHasAct { public static Act Act => Whole() with { Own = new OwnOnly("examples.nobodys") }; }
    private record NoKey : ICommand, IHasAct { public static Act Act => Whole(new ActWho.Holds(null)); }
    private record UnknownFeature : ICommand, IHasAct { public static Act Act => Whole() with { Feature = (Feature)99 }; }

    [Fact]
    [Trait("Case", "ACT-034")]
    public void An_act_that_names_a_key_or_a_feature_nobody_registered_is_refused()
    {
        ShouldBeRefused<UnknownKey>("names the key 'examples.nobodys', which nobody registered");
        ShouldBeRefused<UnknownKeyAmongSeveral>("names the key 'examples.nobodys', which nobody registered");
        ShouldBeRefused<UnknownLift>("names the key 'examples.nobodys', which nobody registered");
        ShouldBeRefused<NoKey>("names the key '', which nobody registered");
        ShouldBeRefused<UnknownFeature>("names the feature 99, which nobody registered");
    }

    private record LinkToPatientData : IQuery<int>, IHasAct { public static Act Act => Whole(new ActWho.LinkHolder()) with { OpensPatientData = true }; }

    [Fact]
    [Trait("Case", "ACT-035")]
    public void An_act_that_opens_patient_data_to_the_holder_of_a_link_is_refused() =>
        ShouldBeRefused<LinkToPatientData>("opens patient data to the holder of a link");

    // ---- Complete, and still wrong ----

    private record LiftedByItsOwnKey : IQuery<int>, IHasAct { public static Act Act => Whole() with { Own = new OwnOnly(Known) }; }
    private record LiftedByTheOneOfSeveral : IQuery<int>, IHasAct { public static Act Act => Whole(new ActWho.HoldsAny(Lifts)) with { Own = new OwnOnly(Lifts) }; }
    private record CommandThatReads : ICommand, IHasAct { public static Act Act => Whole(new ActWho.Holds(Sold)) with { Feature = Feature.Payments, WhenClosed = ActKind.ReadOld }; }
    private record QueryThatReads : IQuery<int>, IHasAct { public static Act Act => CommandThatReads.Act; }
    private record BaseBySoldKey : ICommand, IHasAct { public static Act Act => Whole(new ActWho.Holds(Sold)); }
    private record BaseBySeveral : ICommand, IHasAct { public static Act Act => Whole(new ActWho.HoldsAny(Known, Sold)); }

    [Fact]
    [Trait("Case", "ACT-056")]
    public void An_act_that_lacks_nothing_and_contradicts_itself_is_refused()
    {
        ShouldBeRefused<LiftedByItsOwnKey>("is limited to one's own until 'examples.known', the key it asks for");
        ShouldBeRefused<LiftedByTheOneOfSeveral>("is limited to one's own until 'examples.lifts', the key it asks for");
        Check<CompleteQuery>().ShouldBeEmpty("another of its keys leaves the limit in place");
        ShouldBeRefused<CommandThatReads>("changes something and is declared as reading what was there");
        Check<QueryThatReads>().ShouldBeEmpty();
        ShouldBeRefused<BaseBySoldKey>("is of Base and asks for a key of a sold feature");
        Check<BaseBySeveral>().ShouldBeEmpty("whoever holds the base's key may do it, closed or not");
    }

    private record WithoutAnswer : IRequest, IHasAct { public static Act Act => Whole(); }
    private record Stream : IStreamRequest<int>, IHasAct { public static Act Act => Whole(); }
    private record WithoutResult : IRequest<int>;

    [Fact]
    [Trait("Case", "ACT-057")]
    public void What_can_be_sent_and_is_neither_a_command_nor_a_query_is_refused_with_an_act_too()
    {
        const string fault = "is neither a command nor a query, so nothing checks who may send it";
        ActDeclarations.Requests([typeof(WithoutAnswer), typeof(Stream), typeof(WithoutResult)]).ShouldBe([typeof(WithoutAnswer), typeof(Stream), typeof(WithoutResult)]);
        ShouldBeRefused<WithoutAnswer>(fault);
        ShouldBeRefused<Stream>(fault);
        ShouldBeRefused<WithoutResult>(fault);
        Check<WithoutResult>(ActDeclarations.Name(typeof(WithoutResult))).ShouldContain($"{ActDeclarations.Name(typeof(WithoutResult))}: {fault}", "the list of the older ones doesn't excuse it");
    }

    // ---- Requests without an act ----

    private record OldCommand : ICommand;
    private record OldQuery : IQuery<int>;
    private record NoRequest;

    [Fact]
    [Trait("Case", "ACT-036")]
    public void A_command_or_query_without_an_act_is_refused_unless_it_is_in_the_list()
    {
        ShouldBeRefused<OldCommand>("a new command or query without an act");
        ShouldBeRefused<OldQuery>("a new command or query without an act");
        Check<OldCommand>(ActDeclarations.Name(typeof(OldCommand))).ShouldBeEmpty();
        ActDeclarations.Requests([typeof(OldCommand), typeof(OldQuery), typeof(NoRequest)]).ShouldBe([typeof(OldCommand), typeof(OldQuery)]);
    }

    [Fact]
    [Trait("Case", "ACT-037")]
    public void An_entry_that_was_declared_or_removed_or_is_repeated_is_refused()
    {
        // An entry added for a new request: tests/tools/crossings compares the list with the base branch
        string old = ActDeclarations.Name(typeof(OldCommand)), declared = ActDeclarations.Name(typeof(Complete));

        Check<Complete>(declared).ShouldBe([$"{declared}: declared or gone, remove it from the list"]);
        Check<OldCommand>(old, "Zz.Gone").ShouldBe(["Zz.Gone: declared or gone, remove it from the list"]);
        Check<OldCommand>(old, old).ShouldBe([$"{old}: repeated or out of order in the list"]);
    }
}
