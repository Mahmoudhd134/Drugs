using System.Diagnostics;
using ClinicHub.Application.Common.Abstractions;
using ClinicHub.Domain.Foundation;
using ClinicHub.IntegrationTests.Harness.Builders;
using ClinicHub.IntegrationTests.Harness.Hosting;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Npgsql;
using Shouldly;

namespace ClinicHub.IntegrationTests.Foundation.TestHost;

/// <summary>Who asks, in a scope with no HTTP request: what the token would say.</summary>
public sealed record Caller(int UserId, int? ClinicId, int? StaffId) : ICurrentUser
{
    public static Caller Of(StaffHandle staff) => new(staff.UserId, staff.ClinicId, staff.Id);

    public bool IsAuthenticated => true;
    int? ICurrentUser.UserId => UserId;
    public Guid? SessionId => null;
    public bool IsClinic => ClinicId is not null;
    public bool IsPlatform => !IsClinic;
    public bool IsSuperAdmin => IsPlatform;
}

/// <summary>A collection's app with the example modules (<see cref="ExampleModules"/>) and its logs. <see cref="AppFixture.CreateVariant"/> stays the plain app.</summary>
public sealed class FoundationAppFixture : AppFixture
{
    /// <summary>What this app logged, warnings and up.</summary>
    public CapturedLogs Logs { get; } = new();

    protected override ClinicHubFactory CreateFactory(string connectionString) => new(connectionString, services: services =>
    {
        ExampleModules.Add(services);
        Logs.Register(services);
    });

    /// <summary>Runs <paramref name="work"/> as code inside the application does: in a scope of its own, as <paramref name="caller"/>, in their clinic.</summary>
    public async Task<T> AsAsync<T>(Caller caller, Func<IServiceProvider, Task<T>> work)
    {
        await using var scope = Factory.Services.CreateAsyncScope();
        scope.ServiceProvider.GetRequiredService<CallerOfTheScope>().Caller = caller;
        using var clinic = caller.ClinicId is { } id ? scope.ServiceProvider.GetRequiredService<IClinicScope>().Use(id) : null;
        return await work(scope.ServiceProvider);
    }

    public Task<T> AsAsync<TService, T>(Caller caller, Func<TService, Task<T>> ask) => AsAsync(caller, services => ask(services.GetRequiredService<TService>()));

    /// <summary>Runs <paramref name="work"/> with nobody signed in, in the clinic; as the application's timed work does when <paramref name="isSystem"/>.</summary>
    public async Task<T> WithNobodyAsync<T>(int clinicId, bool isSystem, Func<IServiceProvider, Task<T>> work)
    {
        await using var scope = Factory.Services.CreateAsyncScope();
        if (isSystem) scope.ServiceProvider.GetRequiredService<ISystemCaller>().Enter();
        using var clinic = scope.ServiceProvider.GetRequiredService<IClinicScope>().Use(clinicId);
        return await work(scope.ServiceProvider);
    }

    /// <summary>Each has read what it needs and stands before its first change of <paramref name="table"/>, the kept entries unless said; then the table is given free.</summary>
    public async Task<T[]> AtTheSameMomentAsync<T>(IEnumerable<Func<Task<T>>> calls, string table = "FoundationEntries")
    {
        Task<T>[] running;
        await using (var holder = new NpgsqlConnection(await QueryDbAsync(db => Task.FromResult(db.Database.GetConnectionString()))))
        {
            await holder.OpenAsync();
            await using var transaction = await holder.BeginTransactionAsync();
            await using (var hold = new NpgsqlCommand($"LOCK TABLE \"{table}\" IN EXCLUSIVE MODE", holder, transaction)) await hold.ExecuteNonQueryAsync();
            running = calls.Select(call => call()).ToArray();
            var patience = Stopwatch.StartNew();
            while (await OutsideTheApp.ScalarAsync<int>("SELECT count(DISTINCT pid)::int FROM pg_locks WHERE NOT granted AND database = (SELECT oid FROM pg_database WHERE datname = current_database())") < running.Length)
            {
                patience.Elapsed.ShouldBeLessThan(TimeSpan.FromSeconds(20), "all wait at the table");
                await Task.Delay(20);
            }
            await transaction.CommitAsync();
        }

        return await Task.WhenAll(running);
    }

    /// <summary>The super admin, on the platform or in the template clinic.</summary>
    public async Task<Caller> SuperAdminAsync(bool inTemplate)
    {
        var userId = await QueryDbAsync(db => db.Users.Where(u => u.IsSuperAdmin).Select(u => u.Id).FirstAsync());
        return new Caller(userId, inTemplate ? await TemplateClinicIdAsync() : null, null);
    }

    /// <summary>What the foundation kept for a clinic, oldest first.</summary>
    public Task<List<FoundationEntry>> EntriesAsync(int clinicId) => QueryDbAsync(db =>
        db.FoundationEntries.IgnoreQueryFilters().AsNoTracking().Where(e => e.ClinicId == clinicId).OrderBy(e => e.Id).ToListAsync());

    public Task<int> EntryCountAsync() => QueryDbAsync(db => db.FoundationEntries.IgnoreQueryFilters().CountAsync());
}

[CollectionDefinition(Name)]
public sealed class FoundationCollection : ICollectionFixture<FoundationAppFixture>
{
    public const string Name = "foundation";
}

public abstract class FoundationTest(FoundationAppFixture app) : IntegrationTest(app)
{
    protected FoundationAppFixture Host { get; } = app;

    /// <summary>A new staff member of the clinic with a role holding exactly these keys.</summary>
    protected async Task<StaffHandle> StaffHoldingAsync(ClinicHandle clinic, params string[] keys) =>
        await Data.Staff(clinic).WithRoles((await Data.Role(clinic).WithPermissions(keys)).Id);
}
