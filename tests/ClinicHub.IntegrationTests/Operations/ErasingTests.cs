using System.Security.Claims;
using ClinicHub.Application.Features.Attachments.Contract;
using ClinicHub.Application.Features.Foundation.Contract;
using ClinicHub.Application.Features.Operations.Contract;
using ClinicHub.Domain.Attachments;
using ClinicHub.Infrastructure.Database;
using ClinicHub.Infrastructure.Identity;
using ClinicHub.IntegrationTests.Attachments.TestHost;
using ClinicHub.IntegrationTests.Harness.Assertions;
using ClinicHub.IntegrationTests.Harness.Builders;
using ClinicHub.IntegrationTests.Harness.Hosting;
using ClinicHub.IntegrationTests.Operations.TestHost;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Shouldly;

namespace ClinicHub.IntegrationTests.Operations;

/// <summary><see cref="IErasing"/> until it is built: hidden in a trial copy, never the bytes; nothing at all in a real one.</summary>
[Collection(OperationsCollection.Name)]
[Trait("Area", "operations")]
public class ErasingTests(OperationsAppFixture app) : IntegrationTest(app)
{
    private const int TestPatient = 7;

    /// <summary>A copy where someone is the test patient (an example answer), or nobody is: the app's own answer for now.</summary>
    /// <param name="stuck">A record whose files can't be saved as hidden.</param>
    private ClinicHubFactory Copy(bool isTrial, bool hasTestPatient = true, AttachmentOwner stuck = null) => app.CreateCopy(isTrial, services: services =>
    {
        if (stuck is not null)
            services.ConfigureDbContext<AppDbContext>((_, options) => options.AddInterceptors(new StuckRecord(stuck)));
        if (!hasTestPatient)
            return;
        services.RemoveAll<ITestMode>();
        services.AddScoped<ITestMode, ExampleTestMode>();
    });

    private static AttachmentOwner NewRecord() => new("examples", Guid.NewGuid().ToString("N"));

    /// <summary>A call by the clinic's signed-in owner.</summary>
    private static Task<T> AsOwnerAsync<T>(ClinicHubFactory copy, ClinicHandle clinic, Func<IServiceProvider, Task<T>> act) =>
        copy.InScopeAsync(clinic.Id, services =>
        {
            var claims = new[] { new Claim(AuthClaims.UserId, clinic.Owner.UserId.ToString()) };
            services.Get<IHttpContextAccessor>().HttpContext = new DefaultHttpContext { User = new ClaimsPrincipal(new ClaimsIdentity(claims, "Test")) };
            return act(services);
        });

    private static async Task<AttachmentDto> AddFileAsync(ClinicHubFactory copy, ClinicHandle clinic, AttachmentOwner record) =>
        (await AsOwnerAsync(copy, clinic, services => services.Get<IAttachmentService>().AddAsync(record,
            new AttachmentUpload("example.png", () => new MemoryStream(FileSamples.Png()))))).ShouldSucceed();

    private static Task<EraseAnswer> EraseAsync(ClinicHubFactory copy, ClinicHandle clinic, int patientId, params AttachmentOwner[] records) =>
        AsOwnerAsync(copy, clinic, services =>
            services.Get<IErasing>().EraseTestPatientFilesAsync(new EraseTestPatientFiles(OperationsKit.NewKey(), patientId, records)));

    private static Task<IReadOnlyList<AttachmentDto>> ListAsync(ClinicHubFactory copy, ClinicHandle clinic, AttachmentOwner record) =>
        AsOwnerAsync(copy, clinic, services => services.Get<IAttachmentService>().ListAsync(record));

    private Task<List<Attachment>> RowsAsync() =>
        App.QueryDbAsync(db => db.Attachments.IgnoreQueryFilters().AsNoTracking().OrderBy(a => a.Id).ToListAsync());

    private async Task ShouldChangeNothingAsync(ClinicHubFactory copy, Func<Task> act)
    {
        var disk = new AttachmentDisk(copy.AttachmentRoot);
        var (rows, files) = (await RowsAsync(), disk.All());
        rows.ShouldNotBeEmpty();
        copy.Clock.Advance(TimeSpan.FromMinutes(1));

        await act();

        (await RowsAsync()).ShouldBeEquivalentTo(rows);
        disk.All().ShouldBe(files);
    }

    [Fact]
    [Trait("Case", "REQ-040")]
    public async Task In_a_real_copy_erasing_fails_and_the_files_are_as_they_were()
    {
        var clinic = await Data.Clinic();
        await using var real = Copy(isTrial: false);
        var record = NewRecord();
        await AddFileAsync(real, clinic, record);

        await ShouldChangeNothingAsync(real, async () =>
            (await EraseAsync(real, clinic, TestPatient, record)).ShouldBe(new EraseAnswer(EraseState.Failed, FailureKind.NotAvailable)));

        (await ListAsync(real, clinic, record)).ShouldHaveSingleItem();
    }

    [Fact]
    [Trait("Case", "REQ-041")]
    public async Task In_a_trial_copy_the_test_patients_files_are_hidden_as_a_delete_hides_them_and_the_bytes_stay()
    {
        var clinic = await Data.Clinic();
        await using var trial = Copy(isTrial: true);
        var (visit, letter, notNamed) = (NewRecord(), NewRecord(), NewRecord());
        var erased = new[] { await AddFileAsync(trial, clinic, visit), await AddFileAsync(trial, clinic, visit), await AddFileAsync(trial, clinic, letter) };
        await AddFileAsync(trial, clinic, notNamed);
        var disk = new AttachmentDisk(trial.AttachmentRoot);
        var files = disk.All();

        (await EraseAsync(trial, clinic, TestPatient, visit, letter)).ShouldBe(new EraseAnswer(EraseState.Erased));

        (await ListAsync(trial, clinic, visit)).ShouldBeEmpty();
        (await ListAsync(trial, clinic, letter)).ShouldBeEmpty();
        (await AsOwnerAsync(trial, clinic, s => s.Get<IAttachmentService>().OpenAsync(letter, erased[2].Id))).IsSuccess.ShouldBeFalse();
        var rows = (await RowsAsync()).Where(r => erased.Any(e => e.Id == r.Id)).ToList();
        rows.Count.ShouldBe(3);
        rows.ShouldAllBe(r => r.DeletedAt == trial.Now() && r.DeletedByUserId == clinic.Owner.UserId);
        disk.All().ShouldBe(files);
        (await ListAsync(trial, clinic, notNamed)).ShouldHaveSingleItem();
    }

    [Theory]
    [Trait("Case", "REQ-042")]
    [InlineData(false, TestPatient)]
    [InlineData(true, TestPatient + 1)]
    public async Task Without_a_test_patient_or_for_another_patient_erasing_is_refused_and_nothing_is_hidden(bool hasTestPatient, int patientId)
    {
        var clinic = await Data.Clinic();
        await using var trial = Copy(isTrial: true, hasTestPatient);
        var record = NewRecord();
        await AddFileAsync(trial, clinic, record);

        await ShouldChangeNothingAsync(trial, async () => (await EraseAsync(trial, clinic, patientId, record)).State.ShouldBe(EraseState.Refused));
    }

    [Fact]
    [Trait("Case", "REQ-042")]
    public async Task Another_clinics_files_stay_when_their_record_is_named()
    {
        var clinic = await Data.Clinic();
        var other = await Data.Clinic();
        await using var trial = Copy(isTrial: true);
        var record = NewRecord();
        await AddFileAsync(trial, other, record);

        await ShouldChangeNothingAsync(trial, () => EraseAsync(trial, clinic, TestPatient, record));

        (await ListAsync(trial, other, record)).ShouldHaveSingleItem();
    }

    [Fact]
    [Trait("Case", "REQ-046")]
    public async Task When_one_records_files_cannot_be_hidden_none_are()
    {
        var clinic = await Data.Clinic();
        var (first, stuck) = (NewRecord(), NewRecord());
        await using var trial = Copy(isTrial: true, stuck: stuck);
        await AddFileAsync(trial, clinic, first);
        await AddFileAsync(trial, clinic, stuck);

        await ShouldChangeNothingAsync(trial, async () =>
        {
            // How it says so is open; that it isn't "erased" is not
            EraseAnswer answer = null;
            var fault = await Record.ExceptionAsync(async () => answer = await EraseAsync(trial, clinic, TestPatient, first, stuck));
            (fault is not null || answer.State == EraseState.Failed).ShouldBeTrue($"answered {answer}");
        });
    }

    private sealed class StuckRecord(AttachmentOwner record) : SaveChangesInterceptor
    {
        public override ValueTask<InterceptionResult<int>> SavingChangesAsync(DbContextEventData eventData, InterceptionResult<int> result,
            CancellationToken cancellationToken = default) =>
            eventData.Context!.ChangeTracker.Entries<Attachment>().Any(e => e.State == EntityState.Modified && e.Entity.RefId == record.RefId)
                ? throw new InvalidOperationException("example: the save failed")
                : ValueTask.FromResult(result);
    }

    private sealed class ExampleTestMode : ITestMode
    {
        public PatientsShown Current => PatientsShown.Ordinary;
        public Task<bool> IsTestPatientAsync(int patientId, CancellationToken cancellationToken = default) => Task.FromResult(patientId == TestPatient);
    }
}
