using System.Net;
using ClinicHub.Application.Common.Abstractions;
using ClinicHub.Application.Common.Access;
using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Access.Contract;
using ClinicHub.Application.Features.Access.StaffMembers;
using ClinicHub.Application.Features.Foundation.Contract;
using ClinicHub.Application.Features.Foundation.Places;
using ClinicHub.Domain.Platform;
using ClinicHub.IntegrationTests.Admin;
using ClinicHub.IntegrationTests.Catalog.Migrations;
using ClinicHub.IntegrationTests.Foundation;
using ClinicHub.IntegrationTests.Foundation.TestHost;
using ClinicHub.IntegrationTests.Harness.Assertions;
using ClinicHub.IntegrationTests.Harness.Builders;
using ClinicHub.IntegrationTests.Harness.Hosting;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Shouldly;

namespace ClinicHub.IntegrationTests.Access;

/// <summary>What other modules ask of the staff (docs/testing/catalog/stf.md), each question by its contract.</summary>
[Collection(FoundationCollection.Name)]
[Trait("Area", "access")]
public class StaffAgreementTests(FoundationAppFixture app) : FoundationTest(app)
{
    // ---- Another app on the same database, with a module more ----

    private ClinicHubFactory AppWith(Action<IServiceCollection> modules) => App.CreateVariant(services: services =>
    {
        ExampleModules.Add(services);
        modules(services);
    });

    private static async Task<T> InAsync<T>(ClinicHubFactory variant, Caller caller, Func<IServiceProvider, Task<T>> work)
    {
        await using var scope = variant.Services.CreateAsyncScope();
        scope.ServiceProvider.GetRequiredService<CallerOfTheScope>().Caller = caller;
        using var clinic = scope.ServiceProvider.GetRequiredService<IClinicScope>().Use(caller.ClinicId!.Value);
        return await work(scope.ServiceProvider);
    }

    // ---- The answers of before ----

    [Theory]
    [Trait("Case", "STF-004")]
    [InlineData(false)]
    [InlineData(true)]
    public async Task The_answers_about_jobs_and_staff_have_the_members_of_before(bool isTrial)
    {
        string[] ofARole = ["id", "name", "isOwner", "permissions", "staffCount"];
        string[] ofStaff = ["id", "userId", "phone", "fullName", "isActive", "roles"];
        var clinic = await (isTrial ? Data.Clinic().Trial() : Data.Clinic());
        // One who entered and one who didn't
        await Login.StaffAsync(await Data.Staff(clinic));
        var admin = await Login.SuperAdminAsync();
        static IEnumerable<string> Members(System.Text.Json.Nodes.JsonNode node) => node.AsObject().Select(p => p.Key);

        var roles = (await (await admin.GetAsync(AdminRoutes.Roles(clinic.Id))).ReadNodeAsync()).AsArray();
        roles.Count.ShouldBe(clinic.RoleIds.Count);
        foreach (var role in roles) Members(role).ShouldBe(ofARole, ignoreOrder: true);
        var made = await admin.PostAsync(AdminRoutes.Roles(clinic.Id), new { name = "Desk", permissions = new[] { "drugs.list" } });
        await made.ShouldBeAsync(HttpStatusCode.Created);
        Members(await made.ReadNodeAsync()).ShouldBe(ofARole, ignoreOrder: true);

        var page = (await (await admin.GetAsync(AdminRoutes.Staff(clinic.Id))).ReadNodeAsync()).AsObject();
        page["items"]!.AsArray().Count.ShouldBe(2);
        foreach (var member in page["items"]!.AsArray())
        {
            Members(member).ShouldBe(ofStaff, ignoreOrder: true);
            foreach (var role in member!["roles"]!.AsArray()) Members(role).ShouldBe(["id", "name", "isOwner"], ignoreOrder: true);
        }
        var added = await admin.AddStaffAsync(clinic.Id, Unique.Phone(), "Mona", clinic.RoleId("Doctor"));
        await added.ShouldBeAsync(HttpStatusCode.Created);
        Members(await added.ReadNodeAsync()).ShouldBe(ofStaff, ignoreOrder: true);
    }

    // ---- Who sees patients ----

    private Task<Result<IReadOnlyList<StaffName>>> WhoAsync(Caller caller, bool withStopped = false) =>
        Host.AsAsync<ISeesPatients, Result<IReadOnlyList<StaffName>>>(caller, x => withStopped ? x.ListWithStoppedAsync() : x.ListAsync());

    [Fact]
    [Trait("Case", "STF-005")]
    public async Task The_four_active_ones_see_patients_the_stopped_one_comes_marked_when_asked_and_an_ordinary_clinic_names_nobody()
    {
        var trial = await Data.Clinic().Trial().OwnedBy(Unique.Phone(), "Amal");
        foreach (var name in new[] { "Badr", "Chadi", "Dina" }) await Data.Staff(trial).Named(name);
        await Data.Staff(trial).Named("Essam").Inactive();
        var asks = Caller.Of(trial.Owner);

        (await WhoAsync(asks)).ShouldSucceed().Select(s => (s.FullName, s.IsActive)).ShouldBe([("Amal", true), ("Badr", true), ("Chadi", true), ("Dina", true)]);
        (await WhoAsync(asks, withStopped: true)).ShouldSucceed().Select(s => (s.FullName, s.IsActive))
            .ShouldBe([("Amal", true), ("Badr", true), ("Chadi", true), ("Dina", true), ("Essam", false)], ignoreOrder: true);

        var ordinary = await Data.Clinic();
        await Data.Staff(ordinary).Inactive();
        foreach (var withStopped in new[] { false, true })
            (await WhoAsync(Caller.Of(ordinary.Owner), withStopped)).ShouldBeRefused(HttpStatusCode.Forbidden, "notReleased");
    }

    [Fact]
    [Trait("Case", "STF-006")]
    public async Task The_Arabic_names_come_first_by_their_alphabet_then_the_Latin_ones_by_theirs()
    {
        var trial = await Data.Clinic().Trial().OwnedBy(Unique.Phone(), "Ziad");
        // The shapes of alef are one letter: b, then h, then d after it
        foreach (var name in new[] { "ياسر", "adel", "أحمد", "Basma", "باسم", "آدم", "إبراهيم" }) await Data.Staff(trial).Named(name);

        (await WhoAsync(Caller.Of(trial.Owner))).ShouldSucceed().Select(s => s.FullName)
            .ShouldBe(["إبراهيم", "أحمد", "آدم", "باسم", "ياسر", "adel", "Basma", "Ziad"]);
    }

    // ---- The card ----

    [Fact]
    [Trait("Case", "STF-008")]
    [Trait("Case", "STF-009")]
    public async Task The_card_shows_a_modules_button_to_who_has_its_permission_and_says_nothing_of_it_to_the_others()
    {
        var trial = await Data.Clinic().Trial();
        var staff = await Data.Staff(trial);
        Task<IReadOnlyList<AnnouncedByModule<StaffCardItem>>> ReadAsync(StaffHandle reader) =>
            Host.AsAsync<IPlaceReader, IReadOnlyList<AnnouncedByModule<StaffCardItem>>>(Caller.Of(reader),
                places => places.ReadByModuleAsync<IStaffCard, StaffCardOf, StaffCardItem>(new StaffCardOf(staff.Id)));

        var seen = await ReadAsync(await StaffHoldingAsync(trial, Permissions.Clinic.AccessHistory));
        seen.Select(e => (e.Module, e.Failed)).ShouldBe([(ExampleStaffAndDayModules.HistoryOnCard, false), (ExampleStaffAndDayModules.LateOnCard, true)]);
        seen[0].Answers.ShouldHaveSingleItem().Opens.ShouldBe($"example/{staff.Id}");

        (await ReadAsync(await StaffHoldingAsync(trial, Permissions.Clinic.StaffAccess))).ShouldBeEmpty("not that one of them failed either");
    }

    // ---- Adding a person ----

    private Task<Result<StaffJoined>> AddAsync(ClinicHandle clinic, NewStaffMember person, bool commits = true) =>
        Host.AsAsync(Caller.Of(clinic.Owner), services => services.GetRequiredService<ITransactionRunner>()
            .RunAsync(token => services.GetRequiredService<IStaffJoining>().AddAsync(person, token), _ => commits));

    [Fact]
    [Trait("Case", "STF-010")]
    public async Task A_module_adds_a_person_as_the_staff_page_does_unless_its_own_work_is_rolled_back()
    {
        var trial = await Data.Clinic().Trial();
        var phone = Unique.Phone();
        var laila = new NewStaffMember("Laila", Unique.LocalPhone(phone), [trial.RoleId("Doctor"), trial.RoleId("Manager")], SeesPatients: true);
        var before = await App.RowCountsAsync();

        (await AddAsync(trial, laila, commits: false)).ShouldSucceed().Answer.ShouldBe(StaffJoining.Added);
        (await App.RowCountsAsync()).ShouldBe(before, "rolled back with what it was a part of");

        var joined = (await AddAsync(trial, laila)).ShouldSucceed();
        joined.Answer.ShouldBe(StaffJoining.Added);
        var added = (await (await Login.SuperAdminAsync()).StaffAsync(trial.Id)).Single(s => s.Id == joined.StaffId);
        (added.FullName, added.Phone, added.IsActive).ShouldBe(("Laila", phone, true));
        added.Roles.Select(r => r.Name).ShouldBe(["Doctor", "Manager"]);
    }

    [Theory]
    [Trait("Case", "STF-010")]
    [InlineData(true)]
    [InlineData(false)]
    public async Task Someone_who_is_here_already_is_said_to_be_and_nothing_changes(bool isActive)
    {
        var trial = await Data.Clinic().Trial();
        var staff = await (isActive ? Data.Staff(trial) : Data.Staff(trial).Inactive());
        var before = await TableRows.SnapshotAsync(App);

        var answer = (await AddAsync(trial, new NewStaffMember("Another name", staff.Phone, [trial.RoleId("Manager")], SeesPatients: false))).ShouldSucceed();

        answer.ShouldBe(new StaffJoined(StaffJoining.AlreadyHere, null));
        (await TableRows.SnapshotAsync(App)).ShouldBe(before);
    }

    [Theory]
    [Trait("Case", "STF-010")]
    [InlineData("no name", "nameRequired")]
    [InlineData("no phone", "invalidPhone")]
    [InlineData("no job", "rolesRequired")]
    [InlineData("another clinic's job", "roleNotFound")]
    public async Task The_checks_of_the_staff_page_refuse_a_person_and_nobody_is_added(string fault, string code)
    {
        var trial = await Data.Clinic().Trial();
        var other = await Data.Clinic().Trial();
        var person = new NewStaffMember("Laila", Unique.Phone(), [trial.RoleId("Doctor")], SeesPatients: true);
        var before = await App.RowCountsAsync();

        (await AddAsync(trial, fault switch
        {
            "no name" => person with { FullName = " " },
            "no phone" => person with { Phone = "123" },
            "no job" => person with { RoleIds = [] },
            _ => person with { RoleIds = [other.RoleId("Doctor")] },
        })).Errors.Select(e => e.Code).ShouldBe([code]);

        (await App.RowCountsAsync()).ShouldBe(before);
    }

    [Fact]
    [Trait("Case", "STF-010")]
    public async Task In_an_ordinary_clinic_no_module_adds_anybody()
    {
        var clinic = await Data.Clinic();
        var before = await App.RowCountsAsync();

        (await AddAsync(clinic, new NewStaffMember("Laila", Unique.Phone(), [clinic.RoleId("Doctor")], SeesPatients: true)))
            .ShouldBeRefused(HttpStatusCode.Forbidden, "notReleased");

        (await App.RowCountsAsync()).ShouldBe(before);
    }

    // ---- The ready jobs ----

    /// <summary>A clinic of which nothing was made yet but its own row.</summary>
    private Task<int> EmptyClinicAsync(bool isTrial) => App.QueryDbAsync(async db =>
    {
        var clinic = new Clinic { Name = Unique.Name("Empty", "فارغة"), IsTrial = isTrial };
        db.Clinics.Add(clinic);
        await db.SaveChangesAsync();
        return clinic.Id;
    });

    private Task<ReadyRolesMade> MakeJobsAsync(int clinicId, bool isTrial, bool ownerSeesPatients) =>
        Host.WithNobodyAsync(clinicId, isSystem: false, services => services.GetRequiredService<ITransactionRunner>()
            .RunAsync(token => services.GetRequiredService<IReadyRoles>().MakeAsync(isTrial, ownerSeesPatients, token), _ => true));

    [Theory]
    [Trait("Case", "STF-011")]
    [InlineData(true, true)]
    [InlineData(true, false)]
    [InlineData(false, true)]
    [InlineData(false, false)]
    public async Task A_new_clinic_gets_all_its_ready_jobs_and_an_owner_who_sees_patients_the_doctors_too(bool isTrial, bool ownerSeesPatients)
    {
        var clinicId = await EmptyClinicAsync(isTrial);

        var made = await MakeJobsAsync(clinicId, isTrial, ownerSeesPatients);

        (await ReadyRoles.StoredAsync(App, clinicId)).ShouldBe(isTrial ? ReadyRoles.OfATrialClinic : ReadyRoles.OfAnOrdinaryClinic, ignoreOrder: true);
        var names = await App.QueryDbAsync(db => db.Roles.IgnoreQueryFilters().Where(r => r.ClinicId == clinicId).ToDictionaryAsync(r => r.Id, r => r.Name));
        made.OwnersRoleIds.Select(id => names[id]).ShouldBe(ownerSeesPatients ? ["Owner", "Doctor"] : ["Owner"], ignoreOrder: true);
    }

    [Fact]
    [Trait("Case", "STF-011")]
    public async Task When_one_of_the_ready_jobs_cannot_be_made_none_is()
    {
        var clinicId = await EmptyClinicAsync(isTrial: true);
        // The last of them finds its name taken
        await RenameMigrationKit.InsertRoleAsync(App, clinicId, "Assistant");

        await Should.ThrowAsync<DbUpdateException>(() => MakeJobsAsync(clinicId, isTrial: true, ownerSeesPatients: true));

        (await ReadyRoles.StoredAsync(App, clinicId)).ShouldBe(["Assistant: "]);
    }

    // ---- Stopping a person ----

    private sealed class ExampleOpenBookings : IOpenWork
    {
        public Task<IReadOnlyList<OpenWork>> AnnounceAsync(OpenWorkOf question, CancellationToken cancellationToken) =>
            Task.FromResult<IReadOnlyList<OpenWork>>([new OpenWork(new Sentence("example.bookings"), 3, "example", [OpenWorkChoice.Move])]);
    }

    [Fact]
    [Trait("Case", "STF-018")]
    public async Task A_person_is_stopped_at_once_whatever_is_left_in_their_name_and_whoever_cannot_say()
    {
        await using var variant = AppWith(services => services.AddAnnouncer<IOpenWork, ExampleOpenBookings>("booking"));
        var trial = await Data.Clinic().Trial();
        var staff = await Data.Staff(trial);
        var left = await InAsync(variant, Caller.Of(trial.Owner), services => services.GetRequiredService<IPlaceReader>()
            .ReadByModuleAsync<IOpenWork, OpenWorkOf, OpenWork>(new OpenWorkOf(staff.Id)));
        left.Select(e => (e.Module, e.Failed)).ShouldBe([("booking", false), ("exampleOpenWork", true)], "one says what is left and one can't");

        var person = await Login.On(variant).StaffAsync(staff);
        await person.MeAsync();
        var admin = await Login.On(variant).SuperAdminAsync();
        await (await admin.PutAsync(AdminRoutes.StaffMember(trial.Id, staff.Id), new { fullName = staff.FullName, isActive = false, roleIds = new[] { trial.RoleId("Doctor") } }))
            .ShouldBeOkAsync();

        (await admin.StaffAsync(trial.Id)).Single(s => s.Id == staff.Id).IsActive.ShouldBeFalse();
        await (await person.GetAsync("/api/v1/drugs")).ShouldBeProblemAsync(HttpStatusCode.Forbidden, "noAccess");
    }

    // ---- Who began to read visits ----

    private sealed class AsksWhoBegan : IBeganToReadVisits
    {
        public System.Collections.Concurrent.ConcurrentQueue<int> Asked { get; } = new();

        public Task<IReadOnlyList<int>> CheckAsync(IReadOnlyList<int> staffIds, CancellationToken cancellationToken = default)
        {
            foreach (var id in staffIds) Asked.Enqueue(id);
            return Task.FromResult<IReadOnlyList<int>>([]);
        }
    }

    [Fact]
    [Trait("Case", "STF-019")]
    public async Task Someone_given_the_reading_of_visits_has_it_at_once_and_no_item_appears()
    {
        var trial = await Data.Clinic().Trial();
        var role = await Data.Role(trial).WithPermissions(Permissions.Patients.List);
        var staff = await Data.Staff(trial).WithRoles(role.Id);
        var person = await Login.StaffAsync(staff);
        (await person.MeAsync()).Permissions.ShouldBe(["patients.list"]);

        await Data.UpdateRoleAsync(trial, role.Id, role.Name, Permissions.Patients.List, Permissions.Visits.Read);

        (await person.MeAsync()).Permissions.ShouldBe(["patients.list", "visits.read"]);
        (await Host.EntriesAsync(trial.Id)).ShouldBeEmpty();
    }

    [Fact]
    [Trait("Case", "STF-019")]
    public async Task Each_way_to_change_a_persons_permissions_passes_through_the_one_check()
    {
        var check = new AsksWhoBegan();
        await using var variant = AppWith(services => services.Replace(ServiceDescriptor.Singleton<IBeganToReadVisits>(check)));
        var trial = await Data.Clinic().Trial();
        var role = await Data.Role(trial).WithPermissions(Permissions.Patients.List);
        var staff = await Data.Staff(trial).WithRoles(role.Id);
        var admin = await Login.On(variant).SuperAdminAsync();

        await (await admin.PutAsync(AdminRoutes.Role(trial.Id, role.Id), new { name = role.Name, permissions = new[] { "visits.read" } })).ShouldBeOkAsync();
        check.Asked.Distinct().ShouldBe([staff.Id], "their job was changed");
        check.Asked.Clear();
        await (await admin.PutAsync(AdminRoutes.StaffMember(trial.Id, staff.Id),
            new { fullName = staff.FullName, isActive = true, roleIds = new[] { trial.RoleId("Doctor") } })).ShouldBeOkAsync();
        check.Asked.Distinct().ShouldBe([staff.Id], "they were given another job");
    }

    /// <summary>What <paramref name="change"/> does in an app whose check only listens, and whom it asked about.</summary>
    private async Task<List<int>> AskedAboutAsync(Func<ClinicHubFactory, Task> change)
    {
        var check = new AsksWhoBegan();
        await using var variant = AppWith(services => services.Replace(ServiceDescriptor.Singleton<IBeganToReadVisits>(check)));
        await change(variant);
        return check.Asked.Distinct().ToList();
    }

    [Fact]
    [Trait("Case", "STF-022")]
    public async Task Who_began_to_read_visits_is_asked_of_a_person_who_is_added()
    {
        var trial = await Data.Clinic().Trial();
        var addedId = 0;

        var asked = await AskedAboutAsync(async variant =>
        {
            var answer = await (await Login.On(variant).SuperAdminAsync()).AddStaffAsync(trial.Id, Unique.Phone(), "Mona", trial.RoleId("Doctor"));
            await answer.ShouldBeAsync(HttpStatusCode.Created);
            addedId = (int)(await answer.ReadNodeAsync())["id"];
        });

        asked.ShouldBe([addedId]);
    }

    [Fact]
    [Trait("Case", "STF-022")]
    public async Task Who_began_to_read_visits_is_asked_of_a_person_whom_a_module_adds()
    {
        var trial = await Data.Clinic().Trial();
        StaffJoined joined = null;

        var asked = await AskedAboutAsync(async variant => joined = (await InAsync(variant, Caller.Of(trial.Owner), services => services.GetRequiredService<ITransactionRunner>()
            .RunAsync(token => services.GetRequiredService<IStaffJoining>().AddAsync(new NewStaffMember("Laila", Unique.Phone(), [trial.RoleId("Doctor")], SeesPatients: true), token),
                _ => true))).ShouldSucceed());

        joined.Answer.ShouldBe(StaffJoining.Added);
        asked.ShouldBe([joined.StaffId.Value]);
    }

    private async Task<List<int>> AskedAfterSavingAsync(ClinicHandle clinic, StaffHandle staff, string fullName, bool isActive, string job) =>
        await AskedAboutAsync(async variant => await (await (await Login.On(variant).SuperAdminAsync()).PutAsync(AdminRoutes.StaffMember(clinic.Id, staff.Id),
            new { fullName, isActive, roleIds = new[] { clinic.RoleId(job) } })).ShouldBeOkAsync());

    [Fact]
    [Trait("Case", "STF-022")]
    public async Task Who_began_to_read_visits_is_asked_of_a_stopped_person_who_is_started_again()
    {
        var trial = await Data.Clinic().Trial();
        var stopped = await Data.Staff(trial).WithRole("Doctor").Inactive();

        (await AskedAfterSavingAsync(trial, stopped, stopped.FullName, isActive: true, "Doctor")).ShouldBe([stopped.Id]);
    }

    [Fact]
    [Trait("Case", "STF-022")]
    public async Task A_new_name_alone_asks_nobody_whether_they_began_to_read_visits()
    {
        var trial = await Data.Clinic().Trial();
        var staff = await Data.Staff(trial).WithRole("Doctor");

        (await AskedAfterSavingAsync(trial, staff, "Another name", isActive: true, "Doctor")).ShouldBeEmpty();

        (await AskedAfterSavingAsync(trial, staff, "Another name", isActive: true, "Manager")).ShouldBe([staff.Id], "another job does");
    }

    // ---- The setup line ----

    private sealed class NobodySeesPatients : ISeesPatients
    {
        public Task<Result<IReadOnlyList<StaffName>>> ListAsync(CancellationToken cancellationToken = default) =>
            Task.FromResult(Result<IReadOnlyList<StaffName>>.Success([]));
        public Task<Result<IReadOnlyList<StaffName>>> ListWithStoppedAsync(CancellationToken cancellationToken = default) => ListAsync(cancellationToken);
    }

    /// <summary>What the staff's own line says, and what is left there.</summary>
    private static async Task<(SetupLineState Line, IReadOnlyList<SetupLeft> Left)> ReadSetupAsync(IServiceProvider services)
    {
        var places = services.GetRequiredService<IPlaceReader>();
        var line = (await places.ReadAsync<ISetupLine, NoQuestion, SetupLineState>(NoQuestion.Value, Part.Staff)).ShouldHaveSingleItem();
        var left = (await places.ReadAsync<ISetupLeft, NoQuestion, SetupLeft>(NoQuestion.Value, Part.Staff)).ShouldHaveSingleItem();
        (line.Failed, left.Failed).ShouldBe((false, false));
        return (line.Answers.ShouldHaveSingleItem(), left.Answers);
    }

    private static void ShouldCount(SetupLineState line, int staff)
    {
        // The words of each number («5 موظفين») are the texts of this key
        line.State.Key.ShouldBe("staffing.line.staff");
        Convert.ToInt32(line.State.Values["count"]).ShouldBe(staff);
    }

    [Fact]
    [Trait("Case", "STF-020")]
    public async Task The_line_counts_the_active_ones_and_names_who_never_entered_without_blocking_the_handover()
    {
        var trial = await Data.Clinic().Trial().OwnedBy(Unique.Phone(), "Amal");
        var badr = await Data.Staff(trial).Named("Badr");
        var hoda = await Data.Staff(trial).Named("د. هدى");
        await Data.Staff(trial).Inactive();
        await Login.OwnerAsync(trial);
        await Login.StaffAsync(badr);
        Task<(SetupLineState Line, IReadOnlyList<SetupLeft> Left)> ReadAsync() => Host.AsAsync(Caller.Of(trial.Owner), ReadSetupAsync);

        var (line, left) = await ReadAsync();
        ShouldCount(line, 3);
        var one = left.ShouldHaveSingleItem();
        (one.What.Key, one.BlocksHandover).ShouldBe(("staffing.line.neverEntered", false));
        one.What.Values["names"].ToString().ShouldBe("د. هدى");
        one.Opens.ShouldBe("/staff");

        await Login.StaffAsync(hoda);
        (line, left) = await ReadAsync();
        ShouldCount(line, 3);
        line.Missing.ShouldBeNull();
        left.ShouldBeEmpty();
    }

    [Fact]
    [Trait("Case", "STF-020")]
    public async Task Nobody_who_sees_patients_is_missing_and_blocks_the_handover()
    {
        await using var variant = AppWith(services => services.Replace(ServiceDescriptor.Scoped<ISeesPatients, NobodySeesPatients>()));
        var trial = await Data.Clinic().Trial();
        await Login.OwnerAsync(trial);

        var (line, left) = await InAsync(variant, Caller.Of(trial.Owner), ReadSetupAsync);

        ShouldCount(line, 1);
        line.Missing.Key.ShouldBe("staffing.line.nobodySeesPatients");
        left.Select(l => (l.What.Key, l.Opens, l.BlocksHandover)).ShouldBe([("staffing.line.nobodySeesPatients", "/staff", true)]);
    }

    // ---- What closing the feature would leave ----

    [Fact]
    [Trait("Case", "ACT-082")]
    public async Task The_closing_sentence_of_the_staffs_feature_has_the_active_members_and_the_jobs_of_this_clinic()
    {
        var trial = await Data.Clinic().Trial();
        await Data.Staff(trial);
        await Data.Staff(trial);
        await Data.Staff(trial).Inactive();
        await Data.Role(trial).Named("Night shift");
        var other = await Data.Clinic().Trial();
        await Data.Staff(other);

        async Task<(string, int, int)> ClosingAsync(ClinicHandle clinic)
        {
            var closing = (await Host.AsAsync<ISoldFeatures, Result<Sentence>>(Caller.Of(clinic.Owner), sold => sold.ClosingAsync(Feature.StaffAndPermissions))).ShouldSucceed();
            // The names the text has them by: "Active staff: {{staff}}. Jobs: {{jobs}}."
            closing.Values.Keys.ShouldBe(["staff", "jobs"], ignoreOrder: true);
            return (closing.Key, Convert.ToInt32(closing.Values["staff"]), Convert.ToInt32(closing.Values["jobs"]));
        }

        (await ClosingAsync(trial)).ShouldBe(("access.soldFeatures.staffAndPermissions.closing", 3, 6), "the owner and two; the five ready jobs and one");
        (await ClosingAsync(other)).ShouldBe(("access.soldFeatures.staffAndPermissions.closing", 2, 5));
    }
}
