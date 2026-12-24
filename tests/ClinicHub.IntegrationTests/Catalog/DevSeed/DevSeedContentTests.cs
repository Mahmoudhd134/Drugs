using ClinicHub.Application.Common.Abstractions;
using ClinicHub.Application.Features.Access.Roles;
using ClinicHub.Application.Features.Catalog.Categories;
using ClinicHub.Application.Features.Platform.Clinics;
using ClinicHub.Application.Features.Platform.Provisioning;
using ClinicHub.Domain.Catalog;
using ClinicHub.Infrastructure.Platform;
using ClinicHub.IntegrationTests.Admin;
using ClinicHub.IntegrationTests.Harness.Builders;
using ClinicHub.IntegrationTests.Harness.Hosting;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.Extensions.Logging;
using Shouldly;

namespace ClinicHub.IntegrationTests.Catalog.DevSeed;

/// <summary>
/// What the dev seed stores on a fresh Development database with the shared catalog loaded (platform-admin tech
/// § Dev seed; drugs tech § Edge cases; access tech § Dev seed): the template sample (two own drugs in «العيون», the
/// protocol "After cataract surgery" on VIGAMOX and Prednisolone), both demo clinics owned by "Dev Owner", "Dev
/// Assistant" as Assistant in "Demo clinic" and as the custom "Viewer" in "Second demo clinic"; the trial clinics "Trial 1"
/// and "Trial 2" with the same owner and the assistant as Assistant; the dev phones' rules
/// (the same phone in both settings stays the owner only; an invalid one is a startup error naming its setting); a
/// restart seeds nothing again. Each test runs the seeder of a Development variant on its reset database (no clinic
/// but the template), so the next test starts on a reset one.
/// </summary>
[Collection(CatalogCollection.Name)]
[Trait("Area", "catalog")]
public class DevSeedContentTests(AppFixture app) : IntegrationTest(app)
{
    [Fact]
    [Trait("Case", "CAT-238")]
    [Trait("Case", "TRIAL-031")]
    public async Task A_fresh_dev_database_gets_the_documented_template_sample_demo_clinics_and_staff_and_a_restart_adds_nothing()
    {
        var logs = new CapturedLogs();
        await using var dev = DevApp(Unique.Phone(), Unique.Phone(), logs);

        await SeedAsync(dev);

        Seeded(logs).ShouldHaveSingleItem().ShouldStartWith("Development data seeded in ");
        logs.Of<StartupSeeder>(LogLevel.Warning).ShouldBeEmpty();
        var templateId = await App.TemplateClinicIdAsync();
        var drugs = await App.QueryDbAsync(db => db.Drugs.IgnoreQueryFilters().Where(d => d.ClinicId == templateId).OrderBy(d => d.Id).ToListAsync());
        drugs.Select(d => d.Name).ShouldBe(["Prednisolone acetate 1%", "Timolol 0.5%"]);
        var subCategories = await App.QueryDbAsync(db => db.SubCategories.Where(s => s.CategoryId == CategoryIds.Eye).ToListAsync());
        var antiInflammatories = subCategories.Single(s => s.NameEn == "Eye anti-inflammatories").Id;

        var prednisolone = drugs[0];
        (prednisolone.CategoryId, prednisolone.SubCategoryId).ShouldBe((CategoryIds.Eye, antiInflammatories));
        prednisolone.Description.ShouldBe("steroid eye drops", StringCompareShould.IgnoreCase);
        Dose(prednisolone.DefaultDosing).ShouldBe((1m, "drop", "daily", 4, 4, "weeks"), "1 drop 4 times a day for 4 weeks");
        var timolol = drugs[1];
        (timolol.CategoryId, timolol.SubCategoryId).ShouldBe((CategoryIds.Eye, SubCategoryIds.Glaucoma));
        Dose(timolol.DefaultDosing).ShouldBe((1m, "drop", "daily", 2, null, null), "1 drop twice a day");

        var protocol = await App.QueryDbAsync(db => db.Protocols.IgnoreQueryFilters().Include(g => g.Items)
            .SingleAsync(g => g.ClinicId == templateId));
        protocol.Name.ShouldBe("After cataract surgery");
        var lines = protocol.Items.OrderBy(i => i.Order).ToList();
        var vigamoxId = await App.QueryDbAsync(db => db.Drugs.IgnoreQueryFilters()
            .Where(d => d.ClinicId == null && d.Name == StartupSeeder.SampleSharedDrugName).Select(d => d.Id).SingleAsync());
        lines.Select(i => i.DrugId).ShouldBe([vigamoxId, prednisolone.Id]);
        Dose(lines[0].Dosing).ShouldBe((1m, "drop", "daily", 4, 1, "weeks"), "VIGAMOX: 1 drop 4 times a day for 1 week");
        var taper = lines[1].Dosing;
        taper.ShouldNotBeNull();
        taper.Eye.ShouldBe(DosingCodes.AskEye);
        taper.DoseAmount.ShouldBeNull("the dose comes from the drug");
        taper.TaperSteps.Select(s => $"{s.DoseAmount}|{s.Frequency}|{s.FrequencyValue}|{s.DurationValue}|{s.DurationUnit}")
            .ShouldBe(["|daily|4|1|weeks", "|daily|3|1|weeks", "|daily|2|1|weeks", "|daily|1|1|weeks"], "a taper 4 → 1 times a day, one week each");

        var staff = await StaffAsync();
        staff.Select(s => s.Clinic).Distinct().ShouldBe(FourClinics, ignoreOrder: true);
        staff.ShouldContain(new StaffRow(StartupSeeder.DemoClinicName, StartupSeeder.DevOwnerName, DefaultRoles.Owner));
        staff.ShouldContain(new StaffRow(StartupSeeder.SecondDemoClinicName, StartupSeeder.DevOwnerName, DefaultRoles.Owner));
        staff.ShouldContain(new StaffRow(StartupSeeder.DemoClinicName, StartupSeeder.DevAssistantName, DefaultRoles.Assistant));
        staff.ShouldContain(new StaffRow(StartupSeeder.SecondDemoClinicName, StartupSeeder.DevAssistantName, StartupSeeder.DevViewerRoleName));
        foreach (var trial in TrialClinics)
        {
            staff.ShouldContain(new StaffRow(trial, StartupSeeder.DevOwnerName, DefaultRoles.Owner));
            staff.ShouldContain(new StaffRow(trial, StartupSeeder.DevAssistantName, DefaultRoles.Assistant));
        }
        staff.Count.ShouldBe(8, "the owner and the assistant in each clinic");
        staff.Count(s => s.FullName == StartupSeeder.DevAssistantName).ShouldBe(4, "one role in each clinic");

        // A restart seeds nothing again
        var before = await App.RowCountsAsync();
        logs.Clear();
        await SeedAsync(dev);
        (await App.RowCountsAsync()).ShouldBe(before);
        Seeded(logs).ShouldBeEmpty("nothing seeded, nothing logged");
    }

    [Fact]
    [Trait("Case", "CAT-238")]
    public async Task An_empty_DevOwnerPhone_fills_the_template_only_warning_on_every_start_until_the_setting_is_filled()
    {
        var logs = new CapturedLogs();
        await using (var withoutOwner = DevApp("", Unique.Phone(), logs))
        {
            await SeedAsync(withoutOwner);

            (await TemplateContentAsync()).ShouldBe((2, 1), "the template sample is filled");
            (await App.QueryDbAsync(db => db.Clinics.CountAsync(c => !c.IsTemplate))).ShouldBe(0, "no demo clinic: a clinic needs an owner");
            logs.Of<StartupSeeder>(LogLevel.Warning).ShouldBe([OwnerPhoneEmpty]);
            Seeded(logs).ShouldHaveSingleItem("the template sample was seeded");

            // The next start: the template already has its own drugs (kept as is), still no owner
            logs.Clear();
            await SeedAsync(withoutOwner);

            (await TemplateContentAsync()).ShouldBe((2, 1));
            logs.Of<StartupSeeder>(LogLevel.Warning).ShouldBe([OwnerPhoneEmpty], "warned on every start");
            Seeded(logs).ShouldBeEmpty("nothing was seeded");
        }

        // The setting filled: the demo clinics are seeded, the template is not filled twice
        logs.Clear();
        await using var withOwner = DevApp(Unique.Phone(), Unique.Phone(), logs);
        await SeedAsync(withOwner);

        (await TemplateContentAsync()).ShouldBe((2, 1));
        (await App.QueryDbAsync(db => db.Clinics.Where(c => !c.IsTemplate).Select(c => c.Name).ToListAsync()))
            .ShouldBe(FourClinics, ignoreOrder: true);
        logs.Of<StartupSeeder>(LogLevel.Warning).ShouldBeEmpty();
        Seeded(logs).ShouldHaveSingleItem("the demo clinics were seeded");
    }

    [Fact]
    [Trait("Case", "CAT-238")]
    public async Task The_same_phone_in_both_dev_settings_stays_the_owner_only()
    {
        var phone = Unique.Phone();
        await using var dev = DevApp(phone, phone);

        await SeedAsync(dev);

        var staff = await StaffAsync();
        staff.ShouldBe([
            new StaffRow(StartupSeeder.DemoClinicName, StartupSeeder.DevOwnerName, DefaultRoles.Owner),
            new StaffRow(StartupSeeder.SecondDemoClinicName, StartupSeeder.DevOwnerName, DefaultRoles.Owner),
            .. TrialClinics.Select(trial => new StaffRow(trial, StartupSeeder.DevOwnerName, DefaultRoles.Owner)),
        ], ignoreOrder: true);
        (await App.QueryDbAsync(db => db.Roles.IgnoreQueryFilters().CountAsync(r => r.Name == StartupSeeder.DevViewerRoleName)))
            .ShouldBe(1, "the Viewer role is still created");
    }

    [Theory]
    [Trait("Case", "CAT-238")]
    [InlineData("Platform:DevOwnerPhone")]
    [InlineData("Platform:DevAssistantPhone")]
    public async Task An_invalid_dev_phone_is_a_startup_error_naming_its_setting_and_seeds_no_clinic(string setting)
    {
        await using var dev = DevApp(
            setting == "Platform:DevOwnerPhone" ? "not a phone" : Unique.Phone(),
            setting == "Platform:DevAssistantPhone" ? "not a phone" : Unique.Phone());

        var error = await Should.ThrowAsync<InvalidOperationException>(() => SeedAsync(dev));

        error.Message.ShouldContain(setting);
        (await App.QueryDbAsync(db => db.Clinics.CountAsync(c => !c.IsTemplate))).ShouldBe(0);
    }

    [Fact]
    [Trait("Case", "TRIAL-030")]
    [Trait("Case", "TRIAL-032")]
    [Trait("Case", "TRIAL-036")]
    public async Task Two_of_the_seeded_clinics_are_trial_ones_with_the_templates_copy_and_a_restart_leaves_them()
    {
        await using var dev = DevApp(Unique.Phone(), Unique.Phone());
        await SeedAsync(dev);

        await SeededClinicsShouldBeAsDocumentedAsync();
        await SeedAsync(dev);
        await SeededClinicsShouldBeAsDocumentedAsync();
    }

    private async Task SeededClinicsShouldBeAsDocumentedAsync()
    {
        var clinics = await App.QueryDbAsync(db => db.Clinics.AsNoTracking().ToListAsync());
        clinics.Where(c => c.IsTrial).Select(c => c.Name).ShouldBe(TrialClinics, ignoreOrder: true);
        clinics.Where(c => !c.IsTrial && !c.IsTemplate).Select(c => c.Name)
            .ShouldBe([StartupSeeder.DemoClinicName, StartupSeeder.SecondDemoClinicName], ignoreOrder: true);
        clinics.ShouldAllBe(c => c.Status == "active" && c.DeletedAt == null);
        // As any new clinic: the template's own drugs, and its protocol with its lines
        foreach (var trial in clinics.Where(c => c.IsTrial))
        {
            (await App.QueryDbAsync(db => db.Drugs.IgnoreQueryFilters().Where(d => d.ClinicId == trial.Id).Select(d => d.Name).ToListAsync()))
                .ShouldBe(["Prednisolone acetate 1%", "Timolol 0.5%"], ignoreOrder: true);
            var protocol = await App.QueryDbAsync(db => db.Protocols.IgnoreQueryFilters().Include(p => p.Items).SingleAsync(p => p.ClinicId == trial.Id));
            protocol.Name.ShouldBe("After cataract surgery");
            protocol.Items.Count.ShouldBe(2);
        }
    }

    [Fact]
    [Trait("Case", "TRIAL-033")]
    public async Task A_database_with_a_clinic_gets_nothing()
    {
        await Data.Clinic();
        var before = await App.RowCountsAsync();
        await using var dev = DevApp(Unique.Phone(), Unique.Phone());

        await SeedAsync(dev);

        (await App.RowCountsAsync()).ShouldBe(before);
        (await App.QueryDbAsync(db => db.Clinics.CountAsync(c => c.IsTrial))).ShouldBe(0);
    }

    [Fact]
    [Trait("Case", "TRIAL-037")]
    public async Task A_seed_that_fails_at_its_last_clinic_leaves_nothing_and_the_next_start_seeds_everything()
    {
        var (owner, assistant) = (Unique.Phone(), Unique.Phone());
        await using (var failing = DevApp(owner, assistant, services: FailAtTheLastClinic))
        {
            var before = await App.RowCountsAsync();

            (await Should.ThrowAsync<InvalidOperationException>(() => SeedAsync(failing))).Message.ShouldBe(FailingProvisioner.Message);

            (await App.RowCountsAsync()).ShouldBe(before);
        }

        await using var dev = DevApp(owner, assistant);
        await SeedAsync(dev);

        await SeededClinicsShouldBeAsDocumentedAsync();
        (await TemplateContentAsync()).ShouldBe((2, 1));
    }

    /// <summary>Everything is seeded before "Trial 2" fails.</summary>
    private static void FailAtTheLastClinic(IServiceCollection services)
    {
        var real = services.Single(s => s.ServiceType == typeof(IClinicProvisioner)).ImplementationType;
        services.RemoveAll<IClinicProvisioner>();
        services.AddScoped<IClinicProvisioner>(provider =>
            new FailingProvisioner((IClinicProvisioner)ActivatorUtilities.CreateInstance(provider, real)));
    }

    private sealed class FailingProvisioner(IClinicProvisioner real) : IClinicProvisioner
    {
        public const string Message = "The last clinic fails";

        public Task<ClinicDetails> ProvisionAsync(string name, string ownerPhone, string ownerName, bool isTrial, CancellationToken cancellationToken) =>
            name == FourClinics[^1] ? throw new InvalidOperationException(Message) : real.ProvisionAsync(name, ownerPhone, ownerName, isTrial, cancellationToken);
    }

    [Fact]
    [Trait("Case", "TRIAL-034")]
    public async Task Outside_development_no_clinic_is_seeded()
    {
        await using var dev = DevApp(Unique.Phone(), Unique.Phone());

        await SeedAsync(dev, isDevelopment: false);

        (await App.QueryDbAsync(db => db.Clinics.CountAsync(c => !c.IsTemplate))).ShouldBe(0);
    }

    /// <summary>The trial clinics' names (platform-admin tech § Dev seed).</summary>
    private static readonly string[] TrialClinics = ["Trial 1", "Trial 2"];

    private static readonly string[] FourClinics = [StartupSeeder.DemoClinicName, StartupSeeder.SecondDemoClinicName, .. TrialClinics];

    /// <summary>The app as in Development (its dev phones set); its own startup doesn't run the dev seed.</summary>
    private ClinicHubFactory DevApp(string ownerPhone, string assistantPhone, CapturedLogs logs = null, Action<IServiceCollection> services = null)
    {
        var settings = new Dictionary<string, string>
        {
            ["Platform:DevOwnerPhone"] = ownerPhone,
            ["Platform:DevAssistantPhone"] = assistantPhone,
        };
        var level = CapturedLogs.LevelSetting<StartupSeeder>();
        settings[level.Key] = level.Value;
        var dev = App.CreateVariant(settings, logs is null ? services : logs.Register);
        dev.Start();
        return dev;
    }

    /// <summary>The warning of an empty <c>DevOwnerPhone</c> (platform-admin tech § Dev seed).</summary>
    private const string OwnerPhoneEmpty = "Platform:DevOwnerPhone is empty: the demo clinics are not seeded (a clinic needs an owner)";

    /// <summary>"Logged when something was seeded" (platform-admin tech § Dev seed).</summary>
    private static List<string> Seeded(CapturedLogs logs) =>
        logs.Of<StartupSeeder>(LogLevel.Information).Where(m => m.StartsWith("Development data seeded in ")).ToList();

    /// <summary>The template's own drugs and protocols.</summary>
    private async Task<(int Drugs, int Protocols)> TemplateContentAsync()
    {
        var templateId = await App.TemplateClinicIdAsync();
        return (await App.QueryDbAsync(db => db.Drugs.IgnoreQueryFilters().CountAsync(d => d.ClinicId == templateId)),
            await App.QueryDbAsync(db => db.Protocols.IgnoreQueryFilters().CountAsync(g => g.ClinicId == templateId)));
    }

    private static async Task SeedAsync(ClinicHubFactory dev, bool isDevelopment = true)
    {
        await using var scope = dev.Services.CreateAsyncScope();
        await scope.ServiceProvider.GetRequiredService<IStartupSeeder>().SeedAsync(isDevelopment);
    }

    private static (decimal? Amount, string Unit, string Frequency, int? Times, int? Duration, string DurationUnit) Dose(Dosing dosing)
    {
        dosing.ShouldNotBeNull();
        return (dosing.DoseAmount, dosing.DoseUnit, dosing.Frequency, dosing.FrequencyValue, dosing.DurationValue, dosing.DurationUnit);
    }

    /// <summary>Every staff role of every clinic: (clinic name, staff name, role name).</summary>
    private async Task<List<StaffRow>> StaffAsync()
    {
        var rows = await App.QueryDbAsync(db => db.Staff.IgnoreQueryFilters()
            .SelectMany(s => s.Roles.Select(r => new { s.ClinicId, s.FullName, Role = r.Role.Name }))
            .ToListAsync());
        var clinics = await App.QueryDbAsync(db => db.Clinics.ToDictionaryAsync(c => c.Id, c => c.Name));
        return rows.Select(r => new StaffRow(clinics[r.ClinicId], r.FullName, r.Role)).ToList();
    }

    private sealed record StaffRow(string Clinic, string FullName, string Role);
}
