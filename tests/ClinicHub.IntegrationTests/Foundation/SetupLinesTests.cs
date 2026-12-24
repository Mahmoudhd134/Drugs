using System.Net;
using ClinicHub.Application.Common.Access;
using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Access.Contract;
using ClinicHub.Application.Features.Foundation.Contract;
using ClinicHub.Application.Features.Foundation.Places;
using ClinicHub.Application.Features.Foundation.Setup;
using ClinicHub.Application.Features.Foundation.Setup.Queries.GetSetupLines;
using ClinicHub.IntegrationTests.Foundation.TestHost;
using ClinicHub.IntegrationTests.Harness.Assertions;
using ClinicHub.IntegrationTests.Harness.Clients;
using MediatR;
using Shouldly;

namespace ClinicHub.IntegrationTests.Foundation;

/// <summary>
/// What the modules say on the lines of the setup page, by HTTP. Of the examples, "Services and prices" is seen by who changes prices,
/// "Printouts" by who writes prescriptions, and "Forms", which always fails, by who edits the clinic's details.
/// </summary>
[Collection(FoundationCollection.Name)]
[Trait("Area", "access")]
public class SetupLinesTests(FoundationAppFixture app) : FoundationTest(app)
{
    private const string Route = "/api/v1/clinic-setup/lines";

    private static async Task<List<SetupLineDto>> LinesAsync(ApiClient client, string only = null) =>
        await (await client.GetAsync(only is null ? Route : $"{Route}?only={only}")).ReadAsync<List<SetupLineDto>>();

    private static async Task<SetupLineState> SaidAsync(ApiClient client, string line)
    {
        var said = (await LinesAsync(client, line)).ShouldHaveSingleItem();
        (said.Line, said.Failed).ShouldBe((line, false));
        return said.Answers.ShouldHaveSingleItem();
    }

    // ---- Who hears what ----

    [Fact]
    [Trait("Case", "PLACE-061")]
    public async Task The_owner_gets_every_line_in_the_pages_order_the_failed_one_marked_and_the_others_whole()
    {
        var clinic = await Data.Clinic().Trial();

        var lines = await LinesAsync(await Login.OwnerAsync(clinic));

        lines.Select(l => (l.Line, l.Failed)).ShouldBe([("staff", false), ("services", false), ("forms", true), ("clinicProfile", false), ("printouts", false)]);
        lines[2].Answers.ShouldBeEmpty();
        var services = lines[1].Answers.ShouldHaveSingleItem();
        services.State.Key.ShouldBe("example.names");
        services.State.Values["names"].ToString().ShouldBe(clinic.Owner.FullName);
        services.Missing.ShouldBeNull();
        lines[3].Answers.ShouldHaveSingleItem().Missing.ShouldNotBeNull("nobody wrote the clinic's details yet");
    }

    [Fact]
    [Trait("Case", "PLACE-061")]
    public async Task A_member_gets_the_lines_they_may_see_and_nothing_of_the_others()
    {
        var clinic = await Data.Clinic().Trial();
        foreach (var (keys, expected) in new (string[] Keys, string[] Lines)[]
                 {
                     ([Permissions.Prescriptions.Create, Permissions.Clinic.ServicePrices], ["services", "printouts"]),
                     ([Permissions.Clinic.Details], ["forms", "clinicProfile"]),
                     ([Permissions.Bookings.DayList], []),
                     ([], []),
                 })
        {
            var member = await Login.WithPermissionsAsync(clinic, keys);

            (await LinesAsync(member)).Select(l => l.Line).ShouldBe(expected, string.Join(", ", keys));
        }
    }

    [Fact]
    [Trait("Case", "PLACE-061")]
    public async Task One_line_can_be_asked_again_alone_and_a_hidden_one_gives_nothing()
    {
        var clinic = await Data.Clinic().Trial();
        var (owner, member) = (await Login.OwnerAsync(clinic), await Login.WithPermissionsAsync(clinic, Permissions.Clinic.ServicePrices));

        (await LinesAsync(owner, "services")).ShouldHaveSingleItem().Line.ShouldBe("services");
        (await LinesAsync(owner, "forms")).ShouldHaveSingleItem().Failed.ShouldBeTrue();
        (await LinesAsync(member, "services")).ShouldHaveSingleItem().Line.ShouldBe("services");
        (await LinesAsync(member, "printouts")).ShouldBeEmpty();
        (await LinesAsync(owner, "nothing")).ShouldBeEmpty("no line has this name");
    }

    private static Act SeenBy(string permission) => new() { Who = new ActWho.Holds(permission), Feature = Feature.Base, Part = Part.Setup };

    private sealed class LineThatCannotBeBuilt : ISetupLine
    {
        public LineThatCannotBeBuilt() => throw new InvalidOperationException("The example can't be built.");
        public Task<IReadOnlyList<SetupLineState>> AnnounceAsync(NoQuestion question, CancellationToken cancellationToken) => Task.FromResult<IReadOnlyList<SetupLineState>>([]);
    }

    [Fact]
    [Trait("Case", "PLACE-074")]
    public async Task A_line_that_fails_or_cannot_be_built_is_mentioned_only_to_who_may_see_it()
    {
        var clinic = await Data.Clinic().Trial();
        var may = await StaffHoldingAsync(clinic, Permissions.Clinic.Details, Permissions.Clinic.ServicePrices);
        var mayNot = await StaffHoldingAsync(clinic, Permissions.Clinic.ServicePrices);
        await using var variant = App.CreateVariant(services: services =>
        {
            ExampleModules.Add(services);
            services.AddAnnouncer<ISetupLine, LineThatCannotBeBuilt>(Part.DoctorsHours, SeenBy(Permissions.Clinic.Details));
        });
        variant.Start();

        (await LinesAsync(await Login.On(variant).StaffAsync(may))).Select(l => (l.Line, l.Failed))
            .ShouldBe([("doctorsHours", true), ("services", false), ("forms", true), ("clinicProfile", false)]);

        var other = await Login.On(variant).StaffAsync(mayNot);
        (await LinesAsync(other)).Select(l => (l.Line, l.Failed)).ShouldBe([("services", false)]);
        foreach (var hidden in new[] { "doctorsHours", "forms" })
        {
            (await LinesAsync(other, hidden)).ShouldBeEmpty();
            (await (await other.GetAsync(Route)).ShouldBeOkAsync()).ShouldNotContain(hidden, Case.Insensitive);
        }
    }

    [Fact]
    [Trait("Case", "PLACE-062")]
    public async Task In_an_ordinary_clinic_the_template_and_the_platform_it_is_not_released()
    {
        await (await (await Login.OwnerAsync(await Data.Clinic())).GetAsync(Route)).ShouldBeProblemAsync(HttpStatusCode.Forbidden, "notReleased");
        await (await (await Login.SuperAdminInTemplateAsync()).GetAsync(Route)).ShouldBeProblemAsync(HttpStatusCode.Forbidden, "notReleased");

        // By HTTP the platform is stopped before the question, as at every route of a clinic
        await (await (await Login.SuperAdminAsync()).GetAsync(Route)).ShouldBeAsync(HttpStatusCode.Forbidden);
        (await Host.AsAsync<ISender, Result<IReadOnlyList<SetupLineDto>>>(await Host.SuperAdminAsync(inTemplate: false), sender => sender.Send(new GetSetupLinesQuery())))
            .ShouldBeRefused(HttpStatusCode.Forbidden, "notReleased");

        (await LinesAsync(await Login.OwnerAsync(await Data.Clinic().Trial()))).ShouldNotBeEmpty();
    }

    // ---- The clinic's details ----

    private Task<IReadOnlyList<Announced<SetupLeft>>> LeftAsync(Caller caller) => Host.AsAsync<IPlaceReader, IReadOnlyList<Announced<SetupLeft>>>(caller,
        reader => reader.ReadAsync<ISetupLeft, NoQuestion, SetupLeft>(NoQuestion.Value, Part.ClinicProfile));

    [Fact]
    [Trait("Case", "CLIN-030")]
    public async Task The_clinics_details_say_what_is_missing_and_none_of_it_blocks_the_handover()
    {
        const string shortNameMissing = "clinicProfile.line.shortNameMissing", phoneMissing = "clinicProfile.line.phoneMissing";
        var clinic = await Data.Clinic().Trial();
        var owner = await Login.OwnerAsync(clinic);

        await ShouldLackAsync("clinicProfile.line.bothMissing", shortNameMissing, phoneMissing);
        await owner.WriteProfileAsync(phone: "01000000099");
        await ShouldLackAsync(shortNameMissing, shortNameMissing);
        await owner.WriteProfileAsync(shortName: "عيادة النور", phone: "");
        await ShouldLackAsync(phoneMissing, phoneMissing);

        // The address isn't asked for
        await owner.WriteProfileAsync(phone: "01000000099");
        var whole = await SaidAsync(owner, "clinicProfile");
        (whole.State.Key, whole.Missing).ShouldBe(("clinicProfile.line.state", null));
        var nothing = (await LeftAsync(Caller.Of(clinic.Owner))).ShouldHaveSingleItem();
        nothing.Failed.ShouldBeFalse();
        nothing.Answers.ShouldBeEmpty();

        async Task ShouldLackAsync(string sentence, params string[] missing)
        {
            var said = await SaidAsync(owner, "clinicProfile");
            said.State.Key.ShouldBe("clinicProfile.line.state");
            said.Missing.ShouldNotBeNull(sentence).Key.ShouldBe(sentence);

            var left = (await LeftAsync(Caller.Of(clinic.Owner))).ShouldHaveSingleItem();
            left.Failed.ShouldBeFalse();
            left.Answers.Select(l => (l.What.Key, l.Opens, l.BlocksHandover)).ShouldBe(missing.Select(m => (m, "/clinic-profile", false)));
        }
    }
}
