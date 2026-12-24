using ClinicHub.Application.Common.Access;
using ClinicHub.Application.Features.Access.Authorization;
using ClinicHub.Application.Features.Access.Roles;
using ClinicHub.UnitTests.TestSupport;
using Shouldly;

namespace ClinicHub.UnitTests.Access.Authorization;

/// <summary>The features, the registered keys and the clinic's words for them (foundation tech § Features, permissions, words).</summary>
[Trait("Area", "access")]
public class AgreedPermissionsTests
{
    private static readonly string[] Drugs = ["drugs.list", "drugs.details", "drugs.create", "drugs.update", "drugs.delete"];
    private static readonly string[] Protocols = ["protocols.list", "protocols.details", "protocols.create", "protocols.update", "protocols.delete"];

    [Fact]
    [Trait("Case", "ACT-001")]
    public void The_features_are_the_base_and_the_13_sold_ones()
    {
        Enum.GetNames<Feature>().ShouldBe(
        [
            "Base", "Payments", "Messages", "OnlineBooking", "PatientPage", "FormBuilder", "Services", "StaffAndPermissions",
            "PrintoutDesigner", "OwnerReports", "DoctorShares", "SessionPackages", "Branches", "ClinicLook",
        ], ignoreOrder: true);
        Enum.GetValues<Feature>().ShouldBeUnique();
        Enum.GetValues<Feature>().Where(f => !f.IsSold()).ShouldBe([Feature.Base]);
    }

    /// <summary>The words of the base: those of a sold feature come with its module (ACT-074).</summary>
    private static readonly IReadOnlyList<PermissionWord> OfTheBase =
        PermissionWords.All.Where(w => w.Keys.All(k => PermissionCatalog.All.Single(p => p.Key == k).Feature == Feature.Base)).ToList();

    [Fact]
    [Trait("Case", "ACT-002")]
    public void The_words_are_the_35_agreed_ones_in_six_groups_in_order()
    {
        OfTheBase.Select(w => $"{w.Group}: {string.Join(", ", w.Keys)}").ShouldBe(
            AgreedPermissions.Words.Select(w => $"{Enum.Parse<PermissionGroup>(w.Group, ignoreCase: true)}: {string.Join(", ", w.Keys)}"));

        PermissionWords.All.Select(w => w.Name).ShouldBeUnique();
        OfTheBase.CountBy(w => w.Group).Select(g => (g.Key, g.Value)).ShouldBe(
        [
            (PermissionGroup.Patients, 5), (PermissionGroup.Visit, 8), (PermissionGroup.Files, 2),
            (PermissionGroup.PrescriptionsAndPrintouts, 5), (PermissionGroup.BookingAndQueue, 8), (PermissionGroup.Clinic, 7),
        ]);
    }

    [Fact]
    [Trait("Case", "ACT-003")]
    public void Three_words_stand_for_the_older_keys_every_other_for_one_new_key_and_none_is_left_out()
    {
        IReadOnlyList<string> KeysOf(string word) => PermissionWords.All.Single(w => w.Name == word).Keys;

        KeysOf("managesDrugs").ShouldBe(Drugs, ignoreOrder: true);
        KeysOf("managesProtocols").ShouldBe(Protocols, ignoreOrder: true);
        KeysOf("writesPrescriptions").ShouldBe(["prescriptions.create"]);
        var others = OfTheBase.Where(w => w.Name is not ("managesDrugs" or "managesProtocols" or "writesPrescriptions")).ToList();
        others.Count.ShouldBe(32);
        others.ShouldAllBe(w => w.Keys.Count == 1 && !AgreedPermissions.OfAnOrdinaryClinic.Contains(w.Keys[0]));
        // Under one word each, and every registered one under a word
        PermissionWords.All.SelectMany(w => w.Keys).ShouldBe(PermissionCatalog.All.Select(p => p.Key), ignoreOrder: true);
    }

    [Fact]
    [Trait("Case", "ACT-004")]
    public void The_11_older_keys_are_unchanged_and_the_new_ones_come_after_them()
    {
        PermissionCatalog.All.Select(p => p.Key).ShouldBe(AgreedPermissions.Keys);

        // As access tech § API lists them
        PermissionCatalog.All.Take(11).Select(p => $"{p.Key} [{p.Module}/{p.Resource}] {string.Join(" ", p.Requires)}".TrimEnd()).ShouldBe(
        [
            "drugs.list [catalog/drugs]",
            "drugs.details [catalog/drugs] drugs.list",
            "drugs.create [catalog/drugs] drugs.list",
            "drugs.update [catalog/drugs] drugs.details",
            "drugs.delete [catalog/drugs] drugs.details",
            "protocols.list [catalog/protocols]",
            "protocols.details [catalog/protocols] protocols.list",
            "protocols.create [catalog/protocols] protocols.list drugs.list",
            "protocols.update [catalog/protocols] protocols.details drugs.list",
            "protocols.delete [catalog/protocols] protocols.list",
            "prescriptions.create [prescription/prescriptions] drugs.list",
        ]);
    }

    [Theory]
    [Trait("Case", "ACT-007")]
    [InlineData("Owner", 20)]
    [InlineData("Manager", 19)]
    [InlineData("Doctor", 23)]
    [InlineData("Secretary", 10)]
    [InlineData("Assistant", 5)]
    public void A_ready_role_is_suggested_exactly_its_agreed_words(string role, int count)
    {
        static IEnumerable<string> Words<T>(IEnumerable<T> words, Func<T, IReadOnlyList<string>> keys) => words.Select(w => string.Join(", ", keys(w)));

        var suggested = OfTheBase.Where(w => w.SuggestedFor.Contains(role)).ToList();

        Words(suggested, w => w.Keys).ShouldBe(Words(AgreedPermissions.Words.Where(w => w.SuggestedFor.Contains(role)), w => w.Keys));
        suggested.Count.ShouldBe(count);
        PermissionWords.All.SelectMany(w => w.SuggestedFor).Distinct().Count().ShouldBe(5, "no other role is suggested anything");
    }
}
