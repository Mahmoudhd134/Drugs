using ClinicHub.Application;
using ClinicHub.Application.Common.Abstractions;
using ClinicHub.Application.Features.Access.Authorization;
using ClinicHub.Application.Features.Platform.Contract;
using ClinicHub.Domain.Platform;
using ClinicHub.UnitTests.Attachments.Files;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace ClinicHub.UnitTests.TestSupport;

public enum Place
{
    TrialClinic,
    OrdinaryClinic,
    TemplateClinic,
    Platform,
}

/// <summary>
/// One caller in one place, without a database: the application's own registrations (<c>AddApplication</c>), so a test asks an
/// interface and never names the class behind it, over the few facts below in place of the token, the access cache and the
/// clinic's row. By default an active staff member of an active trial clinic, without a role.
/// </summary>
internal sealed class ClinicInMemory : IAccessCache, ICurrentUser, ICurrentClinic, ITransactionRunner
{
    private const int TheClinic = 7, TheStaff = 3, TheUser = 5, TheRole = 11;

    public Place Place { get; init; } = Place.TrialClinic;
    public bool Suspended { get; init; }
    public bool Deleted { get; init; }
    public bool StaffStopped { get; init; }
    public bool StaffGone { get; init; }
    public bool IsOwner { get; init; }
    /// <summary>Nobody is signed in: the application itself works in the clinic.</summary>
    public bool IsTheSystem { get; init; }
    /// <summary>The keys of the caller's one role; null = no role.</summary>
    public string[] Holds { get; set; }
    public DateTimeOffset Now { get; init; } = new(2027, 1, 2, 19, 0, 0, TimeSpan.Zero);
    /// <summary>More registrations, after the application's: a module's announcers, a mechanism replaced.</summary>
    public Action<IServiceCollection> Modules { get; init; } = _ => { };

    private bool InClinic => Place != Place.Platform;
    private bool ByTheTeam => Place is Place.Platform or Place.TemplateClinic;

    /// <summary>Asks a service in a scope of its own, as one request.</summary>
    public async Task<T> AskAsync<TService, T>(Func<TService, Task<T>> ask)
    {
        var services = new ServiceCollection();
        services.AddLogging();
        services.AddApplication(new ConfigurationBuilder().Build());
        services.AddSingleton<TimeProvider>(new FixedClock(Now));
        services.AddSingleton<IAccessCache>(this);
        services.AddSingleton<ICurrentUser>(this);
        services.Replace(ServiceDescriptor.Singleton<ICurrentClinic>(this));
        services.AddSingleton<ITransactionRunner>(this);
        services.AddSingleton(UnreachableDatabase.Create());
        Modules(services);
        await using var provider = services.BuildServiceProvider();
        await using var scope = provider.CreateAsyncScope();
        scope.ServiceProvider.GetRequiredService<ClinicContext>().ClinicId = InClinic ? TheClinic : null;
        if (IsTheSystem) scope.ServiceProvider.GetRequiredService<ISystemCaller>().Enter();
        return await ask(scope.ServiceProvider.GetRequiredService<TService>());
    }

    // ---- The token ----
    bool ICurrentUser.IsAuthenticated => !IsTheSystem;
    int? ICurrentUser.UserId => IsTheSystem ? null : TheUser;
    Guid? ICurrentUser.SessionId => Guid.Empty;
    int? ICurrentUser.ClinicId => InClinic && !IsTheSystem ? TheClinic : null;
    int? ICurrentUser.StaffId => ByTheTeam || IsTheSystem ? null : TheStaff;
    bool ICurrentUser.IsClinic => InClinic && !IsTheSystem;
    bool ICurrentUser.IsPlatform => !InClinic && !IsTheSystem;
    bool ICurrentUser.IsSuperAdmin => !InClinic && !IsTheSystem;

    // ---- The clinic's row ----
    private string Status => Suspended ? ClinicStatus.Suspended : ClinicStatus.Active;

    Task<CurrentClinic> ICurrentClinic.GetAsync(CancellationToken cancellationToken) =>
        Task.FromResult(InClinic ? new CurrentClinic(TheClinic, "Al Nour", Place == Place.TrialClinic) : null);

    Task<ClinicAccess> IAccessCache.GetClinicAsync(int clinicId, CancellationToken cancellationToken) =>
        Task.FromResult(InClinic && clinicId == TheClinic
            ? new ClinicAccess(TheClinic, Status, Place == Place.TemplateClinic, Place == Place.TrialClinic, Deleted) : null);

    Task<StaffAccess> IAccessCache.GetStaffAsync(int staffId, int userId, int clinicId, CancellationToken cancellationToken) =>
        Task.FromResult(ByTheTeam || StaffGone ? null : new StaffAccess(TheStaff, TheUser, TheClinic, "Amal", !StaffStopped, Status, Deleted,
            Place == Place.TrialClinic, IsOwner, IsOwner || Holds is not null ? [TheRole] : []));

    Task<RoleAccess> IAccessCache.GetRolePermissionsAsync(int roleId, int clinicId, CancellationToken cancellationToken) =>
        Task.FromResult(new RoleAccess(TheRole, TheClinic, Holds ?? []));

    Task<UserAccess> IAccessCache.GetUserAsync(int userId, CancellationToken cancellationToken) =>
        Task.FromResult(new UserAccess(TheUser, ByTheTeam));

    Task IAccessCache.InvalidateStaffAsync(int staffId, CancellationToken cancellationToken) => Task.CompletedTask;
    Task IAccessCache.InvalidateRoleAsync(int roleId, CancellationToken cancellationToken) => Task.CompletedTask;
    Task IAccessCache.InvalidateClinicAsync(int clinicId, CancellationToken cancellationToken) => Task.CompletedTask;
    Task IAccessCache.InvalidateUserAsync(int userId, CancellationToken cancellationToken) => Task.CompletedTask;

    // ---- No transaction is ever open ----
    Task<T> ITransactionRunner.RunAsync<T>(Func<CancellationToken, Task<T>> work, Func<T, bool> commit, CancellationToken cancellationToken) =>
        work(cancellationToken);
    Task<T> ITransactionRunner.ReadAsync<T>(Func<CancellationToken, Task<T>> read, CancellationToken cancellationToken) => read(cancellationToken);
}
