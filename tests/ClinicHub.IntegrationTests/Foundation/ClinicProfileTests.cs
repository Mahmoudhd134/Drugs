using System.Net;
using System.Text.Json.Nodes;
using ClinicHub.Application.Common.Abstractions;
using ClinicHub.Application.Common.Access;
using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Foundation.Contract;
using ClinicHub.Application.Features.Foundation.Profiles;
using ClinicHub.Application.Features.Foundation.Profiles.Commands.SaveClinicProfile;
using ClinicHub.Application.Features.Foundation.Saving;
using ClinicHub.IntegrationTests.Admin;
using ClinicHub.IntegrationTests.Admin.PrescriptionTemplates;
using ClinicHub.IntegrationTests.Foundation.TestHost;
using ClinicHub.IntegrationTests.Harness.Assertions;
using ClinicHub.IntegrationTests.Harness.Builders;
using ClinicHub.IntegrationTests.Harness.Clients;
using MediatR;
using Microsoft.Extensions.DependencyInjection;
using Shouldly;

namespace ClinicHub.IntegrationTests.Foundation;

/// <summary>The clinic's details: who reads and saves them, their limits, two people at once, a press that arrives twice, and what a module gets of them.</summary>
[Collection(FoundationCollection.Name)]
[Trait("Area", "access")]
public class ClinicProfileTests(FoundationAppFixture app) : FoundationTest(app)
{
    private const string ShortName = "عيادة النور";
    private const string Phone = "01000000099";
    private const string Address = "12 شارع النيل";

    private async Task<(ClinicHandle Clinic, ApiClient Owner)> TrialAsync()
    {
        var clinic = await Data.Clinic().Trial();
        return (clinic, await Login.OwnerAsync(clinic));
    }

    private static string Letters(int count) => new('ن', count);

    private static (string ShortName, string Phone, string Address) Values(ClinicProfileDto profile) => (profile.ShortName, profile.Phone, profile.Address);

    /// <summary>Refused at its field, with nothing saved.</summary>
    private async Task ShouldRefuseAsync(ClinicHandle clinic, Func<Task<HttpResponseMessage>> save, string field, string code)
    {
        var before = await Host.DetailsRowsAsync(clinic.Id);

        var problem = await (await save()).ShouldBeProblemAsync(HttpStatusCode.BadRequest, code);

        problem.Errors.ShouldHaveSingleItem().Field.ShouldStartWith(field);
        (await Host.DetailsRowsAsync(clinic.Id)).ShouldBe(before);
    }

    // ---- What a module gets ----

    private async Task<ClinicProfile> AskedByAModuleAsync(ClinicHandle clinic) =>
        (await Host.AsAsync<IClinicProfile, Result<ClinicProfile>>(Caller.Of(clinic.Owner), profile => profile.GetAsync())).ShouldSucceed();

    [Fact]
    [Trait("Case", "CLIN-004")]
    public async Task A_module_gets_what_is_saved_now_and_nothing_for_what_is_missing()
    {
        var (clinic, owner) = await TrialAsync();
        var placeId = await App.OutsideTheApp.ScalarAsync<int>("""SELECT "Id" FROM "ClinicPlaces" WHERE "ClinicId" = @p0""", clinic.Id);

        (await AskedByAModuleAsync(clinic)).ShouldBe(new ClinicProfile(null, null, null, 1, placeId));

        await owner.WriteProfileAsync(ShortName, "0223456789", Address);
        (await AskedByAModuleAsync(clinic)).ShouldBe(new ClinicProfile(ShortName, "0223456789", Address, 1, placeId));

        await owner.WriteProfileAsync(phone: "01000000009");
        (await AskedByAModuleAsync(clinic)).ShouldBe(new ClinicProfile(ShortName, "01000000009", Address, 1, placeId));
    }

    // ---- Who ----

    [Fact]
    [Trait("Case", "CLIN-005")]
    public async Task In_an_ordinary_clinic_they_are_neither_read_nor_saved()
    {
        var ordinary = await Data.Clinic();
        var (trial, trialOwner) = await TrialAsync();
        var owner = await Login.OwnerAsync(ordinary);
        var before = await Host.DetailsRowsAsync(ordinary.Id);
        static Task<HttpResponseMessage> SaveAsync(ApiClient client) => client.SaveProfileAsync(new(ShortName, 0), new(Phone, 0), new(Address, 0));

        await (await owner.GetAsync(ProfileApi.Route)).ShouldBeProblemAsync(HttpStatusCode.Forbidden, "notReleased");
        await (await SaveAsync(owner)).ShouldBeProblemAsync(HttpStatusCode.Forbidden, "notReleased");

        (await Host.DetailsRowsAsync(ordinary.Id)).ShouldBe(before);
        // The same in a trial clinic works
        await (await SaveAsync(trialOwner)).ShouldBeOkAsync();
        Values(await trialOwner.ReadProfileAsync()).ShouldBe((ShortName, Phone, Address));
        (await Host.HistoryAsync(trial.Id)).ShouldHaveSingleItem();
    }

    [Fact]
    [Trait("Case", "CLIN-012")]
    public async Task Who_may_edit_the_details_saves_them_and_a_secretary_who_sends_it_directly_is_refused()
    {
        var (clinic, _) = await TrialAsync();
        var may = await Login.WithPermissionsAsync(clinic, Permissions.Clinic.Details);
        var secretary = await Login.WithRoleAsync(clinic, "Secretary");
        await may.WriteProfileAsync(phone: "0223456789");
        var before = await Host.DetailsRowsAsync(clinic.Id);

        await (await secretary.SaveProfileAsync(phone: new(Phone, 1))).ShouldBeProblemAsync(HttpStatusCode.Forbidden, "forbidden");

        (await Host.DetailsRowsAsync(clinic.Id)).ShouldBe(before);
        await (await may.SaveProfileAsync(phone: new(Phone, 1))).ShouldBeOkAsync();
        (await may.ReadProfileAsync()).Phone.ShouldBe(Phone);
    }

    [Fact]
    [Trait("Case", "CLIN-013")]
    public async Task Every_member_reads_them_whatever_their_role()
    {
        var (clinic, owner) = await TrialAsync();
        await owner.WriteProfileAsync(ShortName, Phone, Address);

        foreach (var role in new[] { "Owner", "Manager", "Doctor", "Secretary", "Assistant" })
            Values(await (await Login.WithRoleAsync(clinic, role)).ReadProfileAsync()).ShouldBe((ShortName, Phone, Address), role);
        Values(await (await Login.WithPermissionsAsync(clinic)).ReadProfileAsync()).ShouldBe((ShortName, Phone, Address), "a role that holds nothing");
    }

    // ---- The limits ----

    [Fact]
    [Trait("Case", "CLIN-007")]
    public async Task A_short_name_has_30_letters_at_most()
    {
        var (clinic, owner) = await TrialAsync();

        await ShouldRefuseAsync(clinic, () => owner.SaveProfileAsync(shortName: new(Letters(31), 0), address: new(Address, 0)), "shortName", "shortNameTooLong");

        await (await owner.SaveProfileAsync(shortName: new(Letters(30), 0))).ShouldBeOkAsync();
        (await owner.ReadProfileAsync()).ShortName.ShouldBe(Letters(30));
    }

    [Fact]
    [Trait("Case", "CLIN-008")]
    public async Task An_address_has_120_letters_at_most()
    {
        var (clinic, owner) = await TrialAsync();

        await ShouldRefuseAsync(clinic, () => owner.SaveProfileAsync(address: new(Letters(121), 0), shortName: new(ShortName, 0)), "address", "addressTooLong");

        await (await owner.SaveProfileAsync(address: new(Letters(120), 0))).ShouldBeOkAsync();
        (await owner.ReadProfileAsync()).Address.ShouldBe(Letters(120));
    }

    [Theory]
    [Trait("Case", "CLIN-009")]
    [InlineData("12345", "12345")]
    [InlineData("123456789012345", "123456789012345")]
    [InlineData("٠١٠٠٠٠٠٠٠٠٩", "01000000009")]
    public async Task A_phone_of_5_to_15_digits_is_kept_with_0_to_9(string typed, string kept)
    {
        var (_, owner) = await TrialAsync();

        (await (await owner.SaveProfileAsync(phone: new(typed, 0))).ReadAsync<ClinicProfileDto>()).Phone.ShouldBe(kept);
        (await owner.ReadProfileAsync()).Phone.ShouldBe(kept);
    }

    [Theory]
    [Trait("Case", "CLIN-009")]
    [InlineData("1234")]
    [InlineData("1234567890123456")]
    [InlineData("+1234 5678 9012 3456")]
    [InlineData("الرقم")]
    [InlineData("الرقم 01000000009")]
    public async Task Any_other_phone_is_refused(string typed)
    {
        var (clinic, owner) = await TrialAsync();
        await owner.WriteProfileAsync(phone: Phone);

        await ShouldRefuseAsync(clinic, () => owner.SaveProfileAsync(phone: new(typed, 1), address: new(Address, 0)), "phone", "clinicPhoneInvalid");

        (await owner.ReadProfileAsync()).Phone.ShouldBe(Phone);
    }

    [Theory]
    [Trait("Case", "CLIN-010")]
    [InlineData("01000000009", "01000000009")]
    [InlineData("0223456789", "0223456789")]
    [InlineData("19123", "19123")]
    [InlineData("010 0000-0009", "01000000009")]
    [InlineData("+20 100 000 0009", "+201000000009")]
    [InlineData("+123 456-789 012 345", "+123456789012345")] // 15 digits: neither the + nor what is between them counts
    public async Task A_mobile_a_landline_and_a_short_number_are_taken_by_their_digits(string typed, string kept)
    {
        var (_, owner) = await TrialAsync();

        await (await owner.SaveProfileAsync(phone: new(typed, 0))).ShouldBeOkAsync();

        (await owner.ReadProfileAsync()).Phone.ShouldBe(kept);
    }

    [Theory]
    [Trait("Case", "CLIN-011")]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public async Task A_value_cleared_is_missing_again(string nothing)
    {
        var (clinic, owner) = await TrialAsync();
        await owner.WriteProfileAsync(ShortName, Phone, Address);

        await (await owner.SaveProfileAsync(new(nothing, 1), new(nothing, 1), new(nothing, 1))).ShouldBeOkAsync();

        Values(await owner.ReadProfileAsync()).ShouldBe((null, null, null));
        var asked = await AskedByAModuleAsync(clinic);
        (asked.ShortName, asked.Phone, asked.Address).ShouldBe((null, null, null));
    }

    [Fact]
    [Trait("Case", "CLIN-011")]
    public async Task Spaces_around_a_value_are_not_kept_and_not_counted()
    {
        var (_, owner) = await TrialAsync();

        await (await owner.SaveProfileAsync(new($"  {Letters(30)}  ", 0), new($" {Phone} ", 0), new($"  {Letters(120)} ", 0))).ShouldBeOkAsync();

        Values(await owner.ReadProfileAsync()).ShouldBe((Letters(30), Phone, Letters(120)));
    }

    public static TheoryData<string> WhatNoLineHolds =>
    [
        "\n", "\r\n", "\t", "\u0007", // a line break, a control character
        "\u2028", "\u2029", // the other two line breaks
        "\u202A", "\u202E", "\u2066", "\u2069", // what turns the text round: the first and the last of each kind
    ];

    [Theory]
    [Trait("Case", "CLIN-038")]
    [MemberData(nameof(WhatNoLineHolds))]
    public async Task A_short_name_or_an_address_with_a_line_break_or_a_mark_that_turns_the_text_round_is_refused_at_its_field(string mark)
    {
        var (clinic, owner) = await TrialAsync();

        await ShouldRefuseAsync(clinic, () => owner.SaveProfileAsync(shortName: new($"عيادة{mark}النور", 0), address: new(Address, 0)), "shortName", "invalidText");
        await ShouldRefuseAsync(clinic, () => owner.SaveProfileAsync(address: new($"12 شارع{mark}النيل", 0), shortName: new(ShortName, 0)), "address", "invalidText");

        await (await owner.SaveProfileAsync(new("عيادة النور", 0), address: new("12 شارع النيل", 0))).ShouldBeOkAsync();
    }

    [Theory]
    [Trait("Case", "CLIN-038")]
    [InlineData("\u200E")]
    [InlineData("\u200F")]
    public async Task A_mark_that_only_says_which_way_a_word_goes_is_allowed(string mark)
    {
        var (_, owner) = await TrialAsync();

        await (await owner.SaveProfileAsync(new($"عيادة{mark}النور", 0), address: new($"12 شارع{mark}النيل", 0))).ShouldBeOkAsync();
    }

    [Fact]
    [Trait("Case", "CLIN-038")]
    public async Task All_that_is_wrong_is_answered_together_in_the_order_of_the_page()
    {
        var (clinic, owner) = await TrialAsync();
        var before = await Host.DetailsRowsAsync(clinic.Id);

        var marks = await (await owner.SaveProfileAsync(new("عيادة\nالنور", 0), new("1234", 0), new("12 شارع\u202Eالنيل", 0)))
            .ShouldBeProblemAsync(HttpStatusCode.BadRequest, "invalidText");
        marks.Errors.Select(e => (e.Field, e.Code)).ShouldBe([("shortName", "invalidText"), ("phone", "clinicPhoneInvalid"), ("address", "invalidText")]);
        var lengths = await (await owner.SaveProfileAsync(new(Letters(31), 0), new("1234", 0), new(Letters(121), 0)))
            .ShouldBeProblemAsync(HttpStatusCode.BadRequest, "shortNameTooLong");
        lengths.Errors.Select(e => (e.Field, e.Code)).ShouldBe([("shortName", "shortNameTooLong"), ("phone", "clinicPhoneInvalid"), ("address", "addressTooLong")]);

        (await Host.DetailsRowsAsync(clinic.Id)).ShouldBe(before);
    }

    public static TheoryData<string> MistakesOfThePage => new()
    {
        """{"phone":{"value":"01000000099","seen":0}}""", // no operation
        """{"operation":"00000000-0000-0000-0000-000000000000","phone":{"value":"01000000099","seen":0}}""",
        """{"operation":"5e0c2f6e-7f43-4a51-9d6b-0f8a4b2c1d3e"}""", // nothing to save
        """{"operation":"5e0c2f6e-7f43-4a51-9d6b-0f8a4b2c1d3e","shortName":null,"phone":null,"address":null}""",
    };

    [Theory]
    [Trait("Case", "CLIN-039")]
    [MemberData(nameof(MistakesOfThePage))]
    public async Task A_save_without_its_operation_or_with_nothing_to_save_is_refused_and_nothing_is_saved(string body)
    {
        var (clinic, owner) = await TrialAsync();
        var before = await Host.DetailsRowsAsync(clinic.Id);

        var problem = await (await owner.SendRawAsync(HttpMethod.Put, ProfileApi.Route, body)).ShouldBeProblemAsync(HttpStatusCode.BadRequest, "invalidRequest");

        problem.Codes.ShouldBe(["invalidRequest"]);
        (await Host.DetailsRowsAsync(clinic.Id)).ShouldBe(before);
    }

    // ---- The platform team ----

    /// <summary>The team has no page of a clinic's details yet, so the command itself: signed in on the platform, working in the clinic.</summary>
    private async Task<Result<ClinicProfileDto>> SaveAsTheTeamAsync(ClinicHandle clinic, string phone) =>
        await Host.AsAsync(await Host.SuperAdminAsync(inTemplate: false), async services =>
        {
            using var _ = services.GetRequiredService<IClinicScope>().Use(clinic.Id);
            return await services.GetRequiredService<ISender>().Send(new SaveClinicProfileCommand(Guid.NewGuid(), null, new ProfileChange(phone, 0), null));
        });

    [Fact]
    [Trait("Case", "CLIN-040")]
    public async Task The_platform_team_saves_a_trial_clinics_details_and_no_ordinary_ones()
    {
        var (clinic, owner) = await TrialAsync();
        var ordinary = await Data.Clinic();
        var before = await Host.DetailsRowsAsync(ordinary.Id);

        (await SaveAsTheTeamAsync(clinic, Phone)).ShouldSucceed().Phone.ShouldBe(Phone);

        (await owner.ReadProfileAsync()).Phone.ShouldBe(Phone);
        var line = (await Host.HistoryAsync(clinic.Id)).ShouldHaveSingleItem();
        line.StaffId.ShouldBeNull("none of the clinic's staff did it");

        (await SaveAsTheTeamAsync(ordinary, Phone)).ShouldBeRefused(HttpStatusCode.Forbidden, "notReleased");
        (await Host.DetailsRowsAsync(ordinary.Id)).ShouldBe(before);
    }

    // ---- The full name ----

    [Fact]
    [Trait("Case", "CLIN-014")]
    public async Task The_full_name_is_the_platforms_one_sent_along_changes_nothing()
    {
        var clinic = await Data.Clinic().Named("عيادة النور للأمراض الجلدية").Trial();
        var owner = await Login.OwnerAsync(clinic);

        await (await owner.SendRawAsync(HttpMethod.Put, ProfileApi.Route,
            $$$"""{"operation":"{{{Guid.NewGuid()}}}","name":"اسم آخر","fullName":"اسم آخر","phone":{"value":"{{{Phone}}}","seen":0} }""")).ShouldBeOkAsync();
        var saved = await owner.ReadProfileAsync();
        (saved.Name, saved.Phone).ShouldBe((clinic.Name, Phone));

        var admin = await Login.SuperAdminAsync();
        await (await admin.PutAsync(AdminRoutes.Clinic(clinic.Id), new { name = "عيادة النور الجديدة" })).ShouldBeOkAsync();
        (await owner.ReadProfileAsync()).Name.ShouldBe("عيادة النور الجديدة");
        (await owner.MeAsync()).Context.ClinicName.ShouldBe("عيادة النور الجديدة", "what the bar shows");
    }

    // ---- Two clinics, two people ----

    [Fact]
    [Trait("Case", "CLIN-015")]
    public async Task One_clinics_save_leaves_the_others_details_and_each_reads_its_own()
    {
        var ((first, firstOwner), (second, secondOwner)) = (await TrialAsync(), await TrialAsync());
        await firstOwner.WriteProfileAsync(ShortName, Phone, Address);
        var firsts = await Host.DetailsRowsAsync(first.Id);

        await secondOwner.WriteProfileAsync("مركز الشفاء", "0223456789", "3 شارع الهرم");

        (await Host.DetailsRowsAsync(first.Id)).ShouldBe(firsts);
        Values(await firstOwner.ReadProfileAsync()).ShouldBe((ShortName, Phone, Address));
        Values(await secondOwner.ReadProfileAsync()).ShouldBe(("مركز الشفاء", "0223456789", "3 شارع الهرم"));
        (await AskedByAModuleAsync(second)).ShortName.ShouldBe("مركز الشفاء");
    }

    /// <summary>The owner and someone else who may edit, who both opened the page before either saved.</summary>
    private async Task<(ClinicHandle Clinic, ApiClient First, ApiClient Second, ProfileNumbers Seen)> TwoWithThePageOpenAsync()
    {
        var (clinic, first) = await TrialAsync();
        var second = await Login.WithPermissionsAsync(clinic, Permissions.Clinic.Details);
        await first.WriteProfileAsync(ShortName, "0223456789", Address);
        var seen = (await first.ReadProfileAsync()).Numbers;
        (await second.ReadProfileAsync()).Numbers.ShouldBe(seen);
        return (clinic, first, second, seen);
    }

    [Fact]
    [Trait("Case", "CLIN-016")]
    public async Task Two_people_who_changed_different_values_both_save()
    {
        var (_, first, second, seen) = await TwoWithThePageOpenAsync();

        await (await first.SaveProfileAsync(phone: new(Phone, seen.Phone))).ShouldBeOkAsync();
        await (await second.SaveProfileAsync(address: new("14 شارع النيل", seen.Address))).ShouldBeOkAsync();

        Values(await first.ReadProfileAsync()).ShouldBe((ShortName, Phone, "14 شارع النيل"));
    }

    [Fact]
    [Trait("Case", "CLIN-017")]
    public async Task Of_two_who_changed_the_same_value_the_first_stays_and_the_second_is_told()
    {
        var (clinic, first, second, seen) = await TwoWithThePageOpenAsync();
        await (await first.SaveProfileAsync(phone: new(Phone, seen.Phone))).ShouldBeOkAsync();
        var before = await Host.DetailsRowsAsync(clinic.Id);

        // Also what nobody else changed isn't saved with it
        await (await second.SaveProfileAsync(phone: new("01000000011", seen.Phone), address: new("14 شارع النيل", seen.Address)))
            .ShouldBeProblemAsync(HttpStatusCode.Conflict, "changedByOther");

        (await Host.DetailsRowsAsync(clinic.Id)).ShouldBe(before);
        var now = await second.ReadProfileAsync();
        Values(now).ShouldBe((ShortName, Phone, Address));
        // Having seen the first's, the second may change it
        await (await second.SaveProfileAsync(phone: new("01000000011", now.Numbers.Phone))).ShouldBeOkAsync();
        (await first.ReadProfileAsync()).Phone.ShouldBe("01000000011");
    }

    [Theory]
    [Trait("Case", "CLIN-017")]
    [InlineData(false)]
    [InlineData(true)]
    public async Task At_the_same_moment_one_is_saved_and_the_other_is_told(bool neverWritten)
    {
        var (clinic, first, second, seen) = await TwoWithThePageOpenAsync();
        if (neverWritten)
        {
            // Nobody wrote anything in this one yet
            (clinic, first) = await TrialAsync();
            second = await Login.WithPermissionsAsync(clinic, Permissions.Clinic.Details);
            seen = new ProfileNumbers(0, 0, 0);
        }
        var history = (await Host.HistoryAsync(clinic.Id)).Count;
        string[] phones = ["01000000011", "01000000012"];

        var answers = await Host.AtTheSameMomentAsync(
        [
            () => first.SaveProfileAsync(phone: new(phones[0], seen.Phone)),
            () => second.SaveProfileAsync(phone: new(phones[1], seen.Phone)),
        ], "SavedChanges");

        var winner = Array.FindIndex(answers, a => a.StatusCode == HttpStatusCode.OK);
        winner.ShouldBeInRange(0, 1);
        await answers[1 - winner].ShouldBeProblemAsync(HttpStatusCode.Conflict, "changedByOther");
        (await first.ReadProfileAsync()).Phone.ShouldBe(phones[winner]);
        (await Host.HistoryAsync(clinic.Id)).Count.ShouldBe(history + 1);
    }

    // ---- A press that arrives twice ----

    private static async Task<bool> WasSavedAsync(ApiClient client, Guid operation) =>
        (await (await client.GetAsync($"/api/v1/saved-changes/{operation}")).ReadAsync<SavedChangeDto>()).Saved;

    [Fact]
    [Trait("Case", "CLIN-018")]
    public async Task The_same_save_again_changes_nothing_and_gets_the_same_answer()
    {
        var (clinic, owner) = await TrialAsync();
        var other = await Login.WithPermissionsAsync(clinic, Permissions.Clinic.Details);
        var operation = Guid.NewGuid();
        Task<HttpResponseMessage> PressAsync() => owner.SaveProfileAsync(new(ShortName, 0), new(Phone, 0), operation: operation);

        var first = await (await PressAsync()).ShouldBeOkAsync();
        var saved = await Host.DetailsRowsAsync(clinic.Id);
        (await (await PressAsync()).ShouldBeOkAsync()).ShouldBe(first);

        (await Host.DetailsRowsAsync(clinic.Id)).ShouldBe(saved);
        (await Host.HistoryAsync(clinic.Id)).ShouldHaveSingleItem();

        // Once more, late: someone else's newer phone stays
        await other.WriteProfileAsync(phone: "01000000011");
        var newer = await Host.DetailsRowsAsync(clinic.Id);
        await (await PressAsync()).ShouldBeOkAsync();
        (await Host.DetailsRowsAsync(clinic.Id)).ShouldBe(newer);
        (await owner.ReadProfileAsync()).Phone.ShouldBe("01000000011");
        (await Host.HistoryAsync(clinic.Id)).Count.ShouldBe(2);
    }

    [Fact]
    [Trait("Case", "CLIN-018")]
    public async Task The_same_save_twice_at_the_same_moment_is_one_change()
    {
        var (clinic, owner) = await TrialAsync();
        var operation = Guid.NewGuid();
        Task<HttpResponseMessage> PressAsync() => owner.SaveProfileAsync(phone: new(Phone, 0), operation: operation);

        var answers = await Host.AtTheSameMomentAsync([PressAsync, PressAsync], "SavedChanges");

        (await answers[0].ShouldBeOkAsync()).ShouldBe(await answers[1].ShouldBeOkAsync());
        (await owner.ReadProfileAsync()).Phone.ShouldBe(Phone);
        (await Host.HistoryAsync(clinic.Id)).ShouldHaveSingleItem();
    }

    [Fact]
    [Trait("Case", "CLIN-018")]
    public async Task Whether_a_save_was_done_is_known_in_its_clinic_alone()
    {
        // One person in both, so what tells the two answers apart is the clinic
        var phone = Unique.Phone();
        var (here, there) = (await Data.Clinic().Trial().OwnedBy(phone), await Data.Clinic().Trial().OwnedBy(phone));
        var owner = await Login.OwnerAsync(here);
        var (saved, refused) = (Guid.NewGuid(), Guid.NewGuid());
        await (await owner.SaveProfileAsync(phone: new(Phone, 0), operation: saved)).ShouldBeOkAsync();
        await (await owner.SaveProfileAsync(phone: new("1234", 1), operation: refused)).ShouldBeProblemAsync(HttpStatusCode.BadRequest, "clinicPhoneInvalid");

        (await WasSavedAsync(owner, saved)).ShouldBeTrue();
        (await WasSavedAsync(owner, refused)).ShouldBeFalse();
        (await WasSavedAsync(owner, Guid.NewGuid())).ShouldBeFalse();
        await owner.EnterClinicAsync(there.Id);
        (await WasSavedAsync(owner, saved)).ShouldBeFalse();
    }

    // ---- Three values in one save ----

    private static readonly (string ShortName, string Phone, string Address) Mine = ("النور", "01000000011", "14 شارع النيل");
    private static readonly (string ShortName, string Phone, string Address) Theirs = ("نور", "01000000012", "16 شارع النيل");

    /// <summary>One press with these of the three values: "shortName", "phone", "address".</summary>
    private static Task<HttpResponseMessage> PressAsync(ApiClient client, Guid operation, (string ShortName, string Phone, string Address) typed, ProfileNumbers seen,
        params string[] pieces) => client.SaveProfileAsync(
        pieces.Contains("shortName") ? new(typed.ShortName, seen.ShortName) : null,
        pieces.Contains("phone") ? new(typed.Phone, seen.Phone) : null,
        pieces.Contains("address") ? new(typed.Address, seen.Address) : null, operation);

    private static readonly string[] AllThree = ["shortName", "phone", "address"];

    [Fact]
    [Trait("Case", "CLIN-037")]
    public async Task Of_three_values_saved_together_none_is_saved_when_someone_else_changed_the_second()
    {
        var (clinic, first, second, seen) = await TwoWithThePageOpenAsync();
        var (winner, loser) = (Guid.NewGuid(), Guid.NewGuid());
        await (await PressAsync(first, winner, Theirs, seen, "phone")).ShouldBeOkAsync();
        var before = await Host.DetailsRowsAsync(clinic.Id);

        // Sent again it is refused again: the first try left nothing that looks like a save
        foreach (var _ in new[] { "once", "again" })
            await (await PressAsync(second, loser, Mine, seen, AllThree)).ShouldBeProblemAsync(HttpStatusCode.Conflict, "changedByOther");

        (await Host.DetailsRowsAsync(clinic.Id)).ShouldBe(before);
        var now = await second.ReadProfileAsync();
        Values(now).ShouldBe((ShortName, Theirs.Phone, Address));
        now.Numbers.ShouldBe(seen with { Phone = seen.Phone + 1 });
        (await WasSavedAsync(second, loser)).ShouldBeFalse();
        (await WasSavedAsync(second, winner)).ShouldBeTrue();
    }

    /// <summary>What the other one changes at that moment, one value alone or all three, and who presses first.</summary>
    public static TheoryData<string, bool> AtThatMoment
    {
        get
        {
            var all = new TheoryData<string, bool>();
            foreach (var others in new[] { "phone", "shortName", "address", "shortName phone address" })
                foreach (var otherFirst in new[] { false, true })
                    all.Add(others, otherFirst);
            return all;
        }
    }

    [Theory]
    [Trait("Case", "CLIN-037")]
    [MemberData(nameof(AtThatMoment))]
    public async Task Of_two_saves_that_meet_on_a_value_one_is_saved_whole_and_the_other_not_at_all(string others, bool otherFirst)
    {
        var clinic = await Data.Clinic().Trial();
        var (me, other) = (await StaffHoldingAsync(clinic, Permissions.Clinic.Details), await StaffHoldingAsync(clinic, Permissions.Clinic.Details));
        var (mine, theirs) = (await Login.StaffAsync(me), await Login.StaffAsync(other));
        await mine.WriteProfileAsync(ShortName, Phone, Address);
        var seen = (await mine.ReadProfileAsync()).Numbers;
        var history = (await Host.HistoryAsync(clinic.Id)).Count;
        var presses = new[]
        {
            (Client: mine, By: me, Operation: Guid.NewGuid(), Typed: Mine, Pieces: AllThree),
            (Client: theirs, By: other, Operation: Guid.NewGuid(), Typed: Theirs, Pieces: others.Split(' ')),
        };
        if (otherFirst) Array.Reverse(presses);

        var answers = await Host.AtTheSameMomentAsync(
            presses.Select(p => (Func<Task<HttpResponseMessage>>)(() => PressAsync(p.Client, p.Operation, p.Typed, seen, p.Pieces))), "SavedChanges");

        answers.Count(a => a.StatusCode == HttpStatusCode.OK).ShouldBe(1);
        var won = Array.FindIndex(answers, a => a.StatusCode == HttpStatusCode.OK);
        await answers[1 - won].ShouldBeProblemAsync(HttpStatusCode.Conflict, "changedByOther");
        var (winner, loser) = (presses[won], presses[1 - won]);

        var now = await mine.ReadProfileAsync();
        bool Has(string piece) => winner.Pieces.Contains(piece);
        Values(now).ShouldBe((Has("shortName") ? winner.Typed.ShortName : ShortName, Has("phone") ? winner.Typed.Phone : Phone, Has("address") ? winner.Typed.Address : Address));
        now.Numbers.ShouldBe(new ProfileNumbers(seen.ShortName + (Has("shortName") ? 1 : 0), seen.Phone + (Has("phone") ? 1 : 0), seen.Address + (Has("address") ? 1 : 0)));
        (await Host.DetailsRowsAsync(clinic.Id)).ShouldAllBe(row => !row.Contains(loser.Operation.ToString()));
        var lines = await Host.HistoryAsync(clinic.Id);
        lines.Count.ShouldBe(history + 1);
        lines[^1].StaffId.ShouldBe(winner.By.Id);
        (await WasSavedAsync(mine, winner.Operation)).ShouldBeTrue();
        (await WasSavedAsync(mine, loser.Operation)).ShouldBeFalse();
    }

    [Theory]
    [Trait("Case", "CLIN-037")]
    [InlineData(false)]
    [InlineData(true)]
    public async Task The_same_press_of_three_values_twice_is_one_change_and_both_are_told_it_is_saved(bool atTheSameMoment)
    {
        var (clinic, owner) = await TrialAsync();
        await owner.WriteProfileAsync(ShortName, Phone, Address);
        var seen = (await owner.ReadProfileAsync()).Numbers;
        var operation = Guid.NewGuid();
        Task<HttpResponseMessage> SendAsync() => PressAsync(owner, operation, Mine, seen, AllThree);

        HttpResponseMessage[] answers = atTheSameMoment ? await Host.AtTheSameMomentAsync([SendAsync, SendAsync], "SavedChanges") : [await SendAsync(), await SendAsync()];

        var next = new ProfileNumbers(seen.ShortName + 1, seen.Phone + 1, seen.Address + 1);
        foreach (var answer in answers)
        {
            await answer.ShouldBeOkAsync();
            var saved = await answer.ReadAsync<ClinicProfileDto>();
            (Values(saved), saved.Numbers).ShouldBe((Mine, next));
        }
        var now = await owner.ReadProfileAsync();
        (Values(now), now.Numbers).ShouldBe((Mine, next));
        (await Host.HistoryAsync(clinic.Id)).Count.ShouldBe(2, "the first writing and this one");
        (await WasSavedAsync(owner, operation)).ShouldBeTrue();
    }

    // ---- The change history ----

    [Fact]
    [Trait("Case", "CLIN-021")]
    public async Task What_is_saved_together_is_one_line_with_the_person_and_every_value_before_and_after()
    {
        var clinic = await Data.Clinic().Trial();
        var person = await StaffHoldingAsync(clinic, Permissions.Clinic.Details);
        var (owner, client) = (await Login.OwnerAsync(clinic), await Login.StaffAsync(person));

        await owner.WriteProfileAsync(ShortName, "0223456789");
        (await ShouldBeOneLineMoreAsync(0, clinic.Owner)).ShouldBe([(null, ShortName), (null, "0223456789")], ignoreOrder: true);

        await client.WriteProfileAsync("النور", Phone, Address);
        (await ShouldBeOneLineMoreAsync(1, person)).ShouldBe([(ShortName, "النور"), ("0223456789", Phone), (null, Address)], ignoreOrder: true);

        async Task<List<(string Before, string After)>> ShouldBeOneLineMoreAsync(int before, StaffHandle by)
        {
            var lines = await Host.HistoryAsync(clinic.Id);
            lines.Count.ShouldBe(before + 1);
            (lines[^1].StaffId, lines[^1].At).ShouldBe((by.Id, Clock.GetUtcNow().UtcDateTime));
            var data = JsonNode.Parse(lines[^1].Data)!;
            ((string)data["line"]).ShouldBe("clinicProfile");
            var values = data["values"]!.AsArray();
            values.Select(v => (string)v["name"]!["key"]).ShouldBeUnique();
            return values.Select(v => ((string)v["before"], (string)v["after"])).ToList();
        }
    }

    [Fact]
    [Trait("Case", "CLIN-021")]
    public async Task A_value_sent_as_it_was_stays_out_of_the_line_and_with_nothing_changed_there_is_none()
    {
        var (clinic, owner) = await TrialAsync();
        await owner.WriteProfileAsync(ShortName, Phone, Address);

        // The same but for its spaces and the digits it is typed with
        var saved = await owner.WriteProfileAsync($" {ShortName} ", "٠١٠ ٠٠٠٠ ٠٠٩٩", Address);
        saved.Numbers.ShouldBe(new ProfileNumbers(2, 2, 2), "saved all the same");
        (await Host.HistoryAsync(clinic.Id)).ShouldHaveSingleItem();

        await owner.WriteProfileAsync(ShortName, Phone, "14 شارع النيل");
        var lines = await Host.HistoryAsync(clinic.Id);
        lines.Count.ShouldBe(2);
        var value = JsonNode.Parse(lines[^1].Data)!["values"]!.AsArray().ShouldHaveSingleItem();
        ((string)value["before"], (string)value["after"]).ShouldBe((Address, "14 شارع النيل"));
    }

    [Fact]
    [Trait("Case", "CLIN-021")]
    public async Task A_refused_save_leaves_no_line()
    {
        var (clinic, first, second, seen) = await TwoWithThePageOpenAsync();
        await (await first.SaveProfileAsync(phone: new(Phone, seen.Phone))).ShouldBeOkAsync();
        var before = (await Host.HistoryAsync(clinic.Id)).Count;

        await (await second.SaveProfileAsync(phone: new("01000000011", seen.Phone))).ShouldBeProblemAsync(HttpStatusCode.Conflict, "changedByOther");
        await (await second.SaveProfileAsync(shortName: new(Letters(31), seen.ShortName))).ShouldBeProblemAsync(HttpStatusCode.BadRequest, "shortNameTooLong");

        (await Host.HistoryAsync(clinic.Id)).Count.ShouldBe(before);
    }

    [Theory]
    [Trait("Case", "CLIN-021")]
    [InlineData("ClinicProfiles", "\"Phone\" <> '01000000013'")] // the values can't be written: no line
    [InlineData("FoundationEntries", "\"Kind\" <> 'change'")] // the line can't be written: no values
    public async Task The_values_and_their_line_are_saved_together_or_not_at_all(string table, string onlyWhen)
    {
        var (clinic, owner) = await TrialAsync();
        await owner.WriteProfileAsync(ShortName, Phone, Address);
        var before = await Host.DetailsRowsAsync(clinic.Id);
        var operation = Guid.NewGuid();
        Task<HttpResponseMessage> PressAsync() => owner.SaveProfileAsync(new("النور", 1), new("01000000013", 1), new("14 شارع النيل", 1), operation);

        await App.OutsideTheApp.ExecuteAsync($"""ALTER TABLE "{table}" ADD CONSTRAINT "CK_Example_Refuses" CHECK ({onlyWhen}) NOT VALID""");
        try
        {
            await (await PressAsync()).ShouldBeAsync(HttpStatusCode.InternalServerError);
        }
        finally
        {
            await App.OutsideTheApp.ExecuteAsync($"""ALTER TABLE "{table}" DROP CONSTRAINT "CK_Example_Refuses" """);
        }

        (await Host.DetailsRowsAsync(clinic.Id)).ShouldBe(before);
        (await WasSavedAsync(owner, operation)).ShouldBeFalse();
        // The same press again, once it can be written
        await (await PressAsync()).ShouldBeOkAsync();
        (await Host.HistoryAsync(clinic.Id)).Count.ShouldBe(2);
    }

    // ---- The paper ----

    [Fact]
    [Trait("Case", "CLIN-029")]
    public async Task A_changed_phone_leaves_the_print_template_and_what_it_prints()
    {
        var (clinic, owner) = await TrialAsync();
        await owner.WriteProfileAsync(phone: "0223456789");
        var admin = await Login.SuperAdminAsync();
        await admin.SaveTemplateAsync(clinic.Id, LayoutBuilder.L().With(LayoutBuilder.Static("ت: 0223456789")));
        async Task<string> PrintedAsync() => await (await owner.GetAsync("/api/v1/prescription-template")).ShouldBeOkAsync();
        var (printed, row) = (await PrintedAsync(), await App.TemplateRowAsync(clinic.Id));
        printed.ShouldContain("0223456789");
        Clock.Advance(TimeSpan.FromMinutes(1));

        (await owner.WriteProfileAsync(phone: "01000000009")).Phone.ShouldBe("01000000009");

        (await PrintedAsync()).ShouldBe(printed);
        var after = await App.TemplateRowAsync(clinic.Id);
        (after.Id, after.Layout, after.UpdatedAt).ShouldBe((row.Id, row.Layout, row.UpdatedAt));
    }
}
