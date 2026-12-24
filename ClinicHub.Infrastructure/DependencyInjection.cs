using ClinicHub.Application.Common.Abstractions;
using ClinicHub.Application.Features.Access.Authorization;
using ClinicHub.Application.Features.Attachments.Files;
using ClinicHub.Application.Features.Foundation.Saving;
using ClinicHub.Application.Features.Foundation.Temporary;
using ClinicHub.Application.Features.Identity.Login;
using ClinicHub.Application.Features.Identity.Sessions;
using ClinicHub.Application.Features.Operations.Requests;
using ClinicHub.Application.Features.Operations.SelfCheck;
using ClinicHub.Infrastructure.Access;
using ClinicHub.Infrastructure.Attachments;
using ClinicHub.Infrastructure.Database;
using ClinicHub.Infrastructure.Foundation;
using ClinicHub.Infrastructure.Identity;
using ClinicHub.Infrastructure.Operations;
using ClinicHub.Infrastructure.Platform;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Hybrid;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace ClinicHub.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddSingleton<ClinicAndTimestampsInterceptor>();
        services.AddDbContext<AppDbContext>((serviceProvider, options) => options
            .UseNpgsql(configuration.GetConnectionString("DefaultConnection"))
            .AddInterceptors(serviceProvider.GetRequiredService<ClinicAndTimestampsInterceptor>()));
        services.AddScoped<IAppDbContext>(serviceProvider => serviceProvider.GetRequiredService<AppDbContext>());
        // One instance per request for all three: the runner knows when its outermost transaction ends
        services.AddScoped<TransactionRunner>();
        services.AddScoped<ITransactionRunner>(serviceProvider => serviceProvider.GetRequiredService<TransactionRunner>());
        services.AddScoped<IPostCommitActions>(serviceProvider => serviceProvider.GetRequiredService<TransactionRunner>());
        services.AddScoped<IAfterCommit>(serviceProvider => serviceProvider.GetRequiredService<TransactionRunner>());

        // In memory. For several servers, register a distributed cache (e.g. AddStackExchangeRedisCache):
        // HybridCache uses it as its second level with no code change
        services.AddHybridCache(options => options.DefaultEntryOptions = new HybridCacheEntryOptions
        {
            Expiration = AccessCache.Expiration,
            LocalCacheExpiration = AccessCache.LocalCacheExpiration,
        });
        services.AddSingleton<IAccessCache, AccessCache>();

        services.AddSingleton<ITokenService, TokenService>();
        // The only sender so far (AppSettings.Validate refuses other modes); an SMS sender goes here
        services.AddSingleton<IOtpSender, DisplayOtpSender>();
        services.AddScoped<IOtpLock, OtpLock>();

        // The only provider so far; a cloud bucket goes here (docs/design/attachments.md § 3)
        services.AddSingleton<IAttachmentFileProvider, PhysicalAttachmentFileProvider>();

        services.AddScoped<IFoundationRows, FoundationRows>();
        services.AddScoped<ISavedChangeRows, SavedChangeRows>();
        services.AddScoped<IRequestRows, RequestRows>();
        services.AddSingleton<ICheckedPart, CheckedData>();
        services.AddSingleton<ICheckedPart, CheckedFiles>();

        services.AddScoped<IStartupSeeder, StartupSeeder>();
        return services;
    }
}
