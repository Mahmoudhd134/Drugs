using ClinicHub.Application.Common.Access;
using ClinicHub.Application.Features.Access.Contract;

namespace ClinicHub.UnitTests.TestSupport;

/// <summary>"Who sees it", said by half: each act lacks one thing, so nobody would ever see what it stands on. And the word its refusal must have.</summary>
internal static class HalfSaidActs
{
    public const string WithoutPart = "without its part", WithoutFeature = "without its feature", AnyOfNothing = "any of nothing", AnyOfNull = "any of null", NobodySaid = "nobody said", UnknownKey = "a key nobody registered",
        UnknownKeyAmongSeveral = "one of several keys nobody registered";

    private const string Nobodys = "examples.nobodys";

    public static readonly Act Whole = new() { Who = new ActWho.HoldsAny(Permissions.Clinic.Details, Permissions.Clinic.ServicePrices), Feature = Feature.Base, Part = Part.Setup };

    public static TheoryData<string> Names => [WithoutPart, WithoutFeature, AnyOfNothing, AnyOfNull, NobodySaid, UnknownKey, UnknownKeyAmongSeveral];

    public static (Act Act, string Gap) Of(string name) => name switch
    {
        WithoutPart => (Whole with { Part = null }, @"\bpart\b"),
        WithoutFeature => (Whole with { Feature = null }, @"\bfeature\b"),
        AnyOfNothing => (Whole with { Who = new ActWho.HoldsAny() }, @"\bwho\b"),
        AnyOfNull => (Whole with { Who = new ActWho.HoldsAny(null) }, @"\bwho\b"),
        NobodySaid => (Whole with { Who = null }, @"\bwho\b"),
        UnknownKey => (Whole with { Who = new ActWho.Holds(Nobodys) }, @"examples\.nobodys"),
        UnknownKeyAmongSeveral => (Whole with { Who = new ActWho.HoldsAny(Permissions.Clinic.Details, Nobodys) }, @"examples\.nobodys"),
        _ => throw new ArgumentOutOfRangeException(nameof(name), name, null),
    };
}
