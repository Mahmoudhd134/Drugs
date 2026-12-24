using ClinicHub.Application.Common.Abstractions;
using ClinicHub.Application.Common.Access;
using ClinicHub.Application.Common.Behaviors;
using ClinicHub.Application.Features.Access.Authorization;
using ClinicHub.Application.Features.Access.Contract;
using ClinicHub.Application.Features.Access.Roles;
using ClinicHub.Application.Features.Access.SoldFeatures;
using ClinicHub.Application.Features.Access.StaffMembers;
using ClinicHub.Application.Features.Access.Temporary;
using ClinicHub.Application.Features.Attachments.Contract;
using ClinicHub.Application.Features.Attachments.Files;
using ClinicHub.Application.Features.Foundation.Contract;
using ClinicHub.Application.Features.Foundation.Days;
using ClinicHub.Application.Features.Foundation.Looks;
using ClinicHub.Application.Features.Foundation.Places;
using ClinicHub.Application.Features.Foundation.Profiles;
using ClinicHub.Application.Features.Foundation.Saving;
using ClinicHub.Application.Features.Foundation.Profiles.Commands.SaveClinicProfile;
using ClinicHub.Application.Features.Foundation.Temporary;
using ClinicHub.Application.Features.Identity.Contract;
using ClinicHub.Application.Features.Identity.Login;
using ClinicHub.Application.Features.Identity.Sessions;
using ClinicHub.Application.Features.Identity.Users;
using ClinicHub.Application.Features.Operations.Contract;
using ClinicHub.Application.Features.Operations.SelfCheck;
using ClinicHub.Application.Features.Operations.Temporary;
using ClinicHub.Application.Features.Platform.Clinics;
using ClinicHub.Application.Features.Platform.Contract;
using ClinicHub.Application.Features.Platform.Provisioning;
using ClinicHub.Application.Features.Platform.Provisioning.Seeders;
using FluentValidation;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace ClinicHub.Application;

public static class DependencyInjection
{
    /// <summary>Config key of the MediatR license (environment variable <c>MediatR__LicenseKey</c> outside Development).</summary>
    public const string MediatRLicenseKey = "MediatR:LicenseKey";

    /// <summary>
    /// The use cases and the services they share. The settings (<c>AuthSettings</c>, <c>OtpSettings</c>,
    /// <c>PlatformSettings</c>, <c>AttachmentSettings</c>, <c>DeploymentSettings</c>) are registered by the Api, which validates them.
    /// </summary>
    public static IServiceCollection AddApplication(this IServiceCollection services, IConfiguration configuration)
    {
        // Builds and validates the permission catalog now: a bad declaration stops the app at startup
        _ = PermissionCatalog.All;

        // Filled per request by the clinic middleware (or IClinicScope, and by the startup seeder)
        services.AddScoped<ClinicContext>();
        services.AddScoped<IClinicContext>(serviceProvider => serviceProvider.GetRequiredService<ClinicContext>());
        // Sets it where the token doesn't: the admin clinic endpoints, provisioning
        services.AddScoped<IClinicScope, ClinicScope>();
        // Entered only by timed and background work
        services.AddScoped<ISystemCaller, SystemCaller>();
        services.TryAddSingleton(TimeProvider.System);

        services.AddMediatR(options =>
        {
            // May be empty in Development: MediatR then only logs a warning
            options.LicenseKey = configuration[MediatRLicenseKey];
            options.RegisterServicesFromAssembly(typeof(DependencyInjection).Assembly);
            // In this order: Logging → Act (may the caller?) → Validation → Transaction → RunningAct (did it keep to its act?) → handler
            options.AddOpenBehavior(typeof(LoggingBehavior<,>));
            options.AddOpenBehavior(typeof(ActBehavior<,>));
            options.AddOpenBehavior(typeof(ValidationBehavior<,>));
            options.AddOpenBehavior(typeof(TransactionBehavior<,>));
            options.AddOpenBehavior(typeof(RunningActBehavior<,>));
        });

        services.AddValidatorsFromAssembly(typeof(DependencyInjection).Assembly, includeInternalTypes: true);

        // Application services shared by use cases (and the Api's authorization handlers)
        services.AddScoped<IMembershipService, MembershipService>();
        services.AddScoped<IPermissionService, PermissionService>();
        services.AddScoped<IClinicPermissionList, ClinicPermissionList>();
        services.AddScoped<ISessionService, SessionService>();
        services.AddScoped<IIdentitySeeder, IdentitySeeder>();
        services.AddScoped<IUserAccounts, UserAccounts>();
        services.AddSingleton<IPhoneNormalizer, PhoneNormalizer>();
        services.AddScoped<IAttachmentService, AttachmentService>();

        // What the modules ask of each other
        services.AddScoped<IActCheck, ActCheck>();
        services.AddScoped<RunningActs>();
        services.AddScoped<IRunningAct>(serviceProvider => serviceProvider.GetRequiredService<RunningActs>());
        services.AddScoped<IRunningActs>(serviceProvider => serviceProvider.GetRequiredService<RunningActs>());
        services.AddScoped<IRolledBack>(serviceProvider => serviceProvider.GetRequiredService<RunningActs>());
        services.AddScoped<IOpenFeatures, EveryFeatureOpen>();
        services.AddScoped<IActiveStaff, ActiveStaff>();
        services.AddScoped<ILoginLimits, LoginLimits>();
        services.AddScoped<ICurrentClinic, CurrentClinicReader>();
        services.AddScoped<IOpenClinic, OpenClinicReader>();
        services.AddScoped<IPlaceReader, PlaceReader>();
        services.AddScoped<IClinicLooks, ClinicLooks>();
        services.AddScoped<IFirstPlace, FirstPlace>();
        services.AddScoped<ISavedChanges, SavedChanges>();
        services.AddScoped<IReadyRoles, ReadyRoles>();
        services.AddScoped<IStaffEntries, StaffEntries>();
        services.AddScoped<ISoldFeatures, SoldFeatureList>();
        services.AddScoped<IStaffJoining, TemporaryStaffJoining>();
        services.AddScoped<IPinConfirmation, TemporaryPinConfirmation>();
        services.AddScoped<IBeganToReadVisits, TemporaryBeganToReadVisits>();

        // The foundation's mechanisms: each is a temporary answer until it is built, then its line here changes and no module does
        services.AddScoped<IReleases, TemporaryReleases>();
        services.AddScoped<ITestMode, TemporaryTestMode>();
        services.AddScoped<IClinicProfile, ClinicProfileReader>();
        services.AddScoped<IClinicDay, ClinicDay>();
        services.AddScoped<ISeesPatients, TemporarySeesPatients>();
        services.AddScoped<IWaysOfWorking, TemporaryWaysOfWorking>();
        services.AddScoped<IStopping, TemporaryStopping>();
        services.AddScoped<IChangeLog, TemporaryChangeLog>();
        services.AddScoped<IAccessLog, TemporaryAccessLog>();
        services.AddScoped<IWaitingForYou, TemporaryWaitingForYou>();
        services.AddScoped<IApprovals, TemporaryApprovals>();
        services.AddScoped<IVersions, TemporaryVersions>();
        services.AddScoped<IFoundationEntryWriter, FoundationEntryWriter>();

        // The infrastructure's six requests, in the same way, and the self-check
        services.AddScoped<ISending, TemporarySending>();
        services.AddScoped<IAttempts, TemporaryAttempts>();
        services.AddScoped<IErasing, TemporaryErasing>();
        services.AddScoped<IOutcomes, SavedOutcomes>();
        services.AddScoped<IBackups, TemporaryBackups>();
        services.AddScoped<ITimedRequests, TemporaryTimedRequests>();
        services.AddSingleton<ISelfCheck, LastSelfCheck>();

        // Work with nobody pressing: the Api runs a hosted service for each
        services.AddBackgroundWork<SelfCheckRound>(every: TimeSpan.FromMinutes(1));
        services.AddBackgroundWork<TimedWorkRound>(every: TimeSpan.FromMinutes(1));
        services.AddBackgroundWork<SendingRound>(every: TimeSpan.FromMinutes(1));

        // Clinic provisioning (design D5): the seeders run in their Order
        services.AddScoped<IClinicProvisioner, ClinicProvisioner>();
        services.AddScoped<IClinicSeeder, DefaultRolesSeeder>();
        services.AddScoped<IClinicSeeder, OwnerSeeder>();
        services.AddScoped<IClinicSeeder, TemplateCatalogSeeder>();

        // What the modules say at the shared places, and the features they sell
        services.AddAnnouncer<ISetupLine, StaffLine>(Part.Staff, SeesStaffLine);
        services.AddAnnouncer<ISetupLeft, StaffLeft>(Part.Staff);
        services.AddAnnouncer<IDownloadPart, StaffDownload>("access");
        services.AddAnnouncer<ISetupLine, ClinicProfileLine>(Part.ClinicProfile, SaveClinicProfileCommand.Act);
        services.AddAnnouncer<ISetupLeft, ClinicProfileLeft>(Part.ClinicProfile);
        services.AddAnnouncer<IDownloadPart, ClinicProfileDownload>("clinic");
        services.AddSoldFeature<StaffAndPermissionsNumbers>("access", StaffAndPermissionsFeature.Declaration);

        services.CheckAnnouncers();
        services.CheckSoldFeatures();
        return services;
    }

    /// <summary>Whoever may do anything to the staff.</summary>
    private static readonly Act SeesStaffLine = new()
    {
        Who = new ActWho.HoldsAny(Permissions.Clinic.StaffAccess, Permissions.Staff.Add, Permissions.Staff.ChangeJob, Permissions.Staff.EditJobs),
        Feature = Feature.Base, Part = Part.Staff, PlatformToo = true,
    };
}
