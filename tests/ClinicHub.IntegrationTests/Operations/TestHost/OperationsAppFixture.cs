using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Operations.Contract;
using ClinicHub.Application.Features.Operations.Requests;
using ClinicHub.Application.Features.Operations.SelfCheck;
using ClinicHub.Infrastructure.Database;
using ClinicHub.IntegrationTests.Harness.Hosting;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace ClinicHub.IntegrationTests.Operations.TestHost;

/// <summary>
/// A collection's app as a trial copy, with an example module: its timed work (<see cref="Works"/>), a command that runs what a
/// test gives it, and a meeting point for two calls at the same moment. No carrier: a test that needs one takes a copy with it.
/// </summary>
public sealed class OperationsAppFixture : AppFixture
{
    public ExampleWorks Works { get; } = new();
    public MeetingPoint MeetingPoint { get; } = new();

    protected override ClinicHubFactory CreateFactory(string connectionString) =>
        new(connectionString, Copies.Settings(isTrial: true), services => AddExamples(services, withTheModule: true));

    /// <summary>Another running copy on this database, with a clock of its own; also "the application starts again".</summary>
    /// <param name="withTheModule">False: the example module was taken out.</param>
    public ClinicHubFactory CreateCopy(bool isTrial = true, ICarrier carrier = null, bool withTheModule = true, CapturedLogs logs = null,
        Action<IServiceCollection> services = null)
    {
        var copy = CreateVariant(Copies.Settings(isTrial, logEverything: logs is not null), all =>
        {
            AddExamples(all, withTheModule);
            if (carrier is not null)
                all.AddSingleton(carrier);
            logs?.Register(all);
            services?.Invoke(all);
        });
        copy.Start();
        return copy;
    }

    private void AddExamples(IServiceCollection services, bool withTheModule)
    {
        services.AddTransient<IRequestHandler<ExampleCommand, Result>, ExampleCommandHandler<ExampleCommand>>();
        services.AddTransient<IRequestHandler<ExampleCommandThatCommitsAnyway, Result>, ExampleCommandHandler<ExampleCommandThatCommitsAnyway>>();
        services.AddTransient<IRequestHandler<ExampleCommandOfTheSystem, Result>, ExampleCommandHandler<ExampleCommandOfTheSystem>>();
        services.AddSingleton(Works);
        if (withTheModule)
            services.AddTimedWork<ExampleWork>(ExampleWorks.Name);
        services.ConfigureDbContext<AppDbContext>((_, options) => options.AddInterceptors(MeetingPoint));
        // Background work too; its tests have an app of their own (SelfCheckAppFixture)
        services.RemoveAll<ISelfCheck>();
        services.AddSingleton<ISelfCheck, IdleSelfCheck>();
    }

    private sealed class IdleSelfCheck : ISelfCheck
    {
        public Task RunAsync(CancellationToken cancellationToken) => Task.CompletedTask;
        public SelfCheckResult Last => new(false, [], null);
    }
}

public static class Copies
{
    /// <summary>The settings of a trial copy or a real one.</summary>
    /// <param name="logEverything">Every category from the lowest level on, over the Testing settings.</param>
    public static Dictionary<string, string> Settings(bool isTrial, bool logEverything = false)
    {
        var settings = new Dictionary<string, string> { ["Deployment:IsTrialCopy"] = isTrial.ToString() };
        if (logEverything)
            foreach (var category in new[]
                     {
                         "Default", "Microsoft.AspNetCore", "Microsoft.AspNetCore.StaticFiles", "Microsoft.EntityFrameworkCore",
                         "Microsoft.EntityFrameworkCore.Database.Command", "Microsoft.EntityFrameworkCore.Model.Validation",
                     })
                settings[$"Logging:LogLevel:{category}"] = "Trace";
        return settings;
    }
}
