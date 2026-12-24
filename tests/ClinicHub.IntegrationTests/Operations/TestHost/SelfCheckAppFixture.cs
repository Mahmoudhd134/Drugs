using System.Data.Common;
using System.Net.Sockets;
using ClinicHub.Infrastructure.Database;
using ClinicHub.IntegrationTests.Harness.Hosting;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.Extensions.DependencyInjection;
using Npgsql;

namespace ClinicHub.IntegrationTests.Operations.TestHost;

/// <summary>A collection's app whose way to the database can be cut while it runs (<see cref="Line"/>).</summary>
public sealed class SelfCheckAppFixture : AppFixture
{
    public DatabaseLine Line { get; } = new();

    protected override ClinicHubFactory CreateFactory(string connectionString) => new(connectionString, services: AddLine);

    /// <summary>Another running copy, just started: it hasn't checked itself yet.</summary>
    public ClinicHubFactory CreateCopy(bool isTrial)
    {
        var copy = CreateVariant(Copies.Settings(isTrial), AddLine);
        copy.Start();
        return copy;
    }

    /// <summary>A real copy whose background rounds run, logging the database's commands as a server's settings do. Its clock moves by the test alone.</summary>
    public ClinicHubFactory CreateRunningCopy(CapturedLogs logs)
    {
        var settings = Copies.Settings(isTrial: false);
        settings["Deployment:RunsBackgroundWork"] = "true";
        foreach (var category in new[] { "Default", "Microsoft.EntityFrameworkCore", "Microsoft.EntityFrameworkCore.Database.Command" })
            settings[$"Logging:LogLevel:{category}"] = "Information";
        var copy = CreateVariant(settings, services =>
        {
            AddLine(services);
            logs.Register(services);
        });
        copy.Start();
        return copy;
    }

    private void AddLine(IServiceCollection services) =>
        services.ConfigureDbContext<AppDbContext>((_, options) => options.AddInterceptors(Line));
}

/// <summary>The application's connections to the database: open, refused as when the server is down, or never answered.</summary>
public sealed class DatabaseLine : DbConnectionInterceptor
{
    /// <summary>The text of the error a refused connection throws.</summary>
    public const string ErrorText = "Failed to connect to 192.0.2.44:5432 as example_user";

    public enum LineState
    {
        Open,
        Refused,
        Silent,
    }

    private int asked;

    public volatile LineState State;

    /// <summary>How many connections the application asked for.</summary>
    public int Asked => Volatile.Read(ref asked);

    public override async ValueTask<InterceptionResult> ConnectionOpeningAsync(DbConnection connection, ConnectionEventData eventData,
        InterceptionResult result, CancellationToken cancellationToken = default)
    {
        Interlocked.Increment(ref asked);
        if (State == LineState.Silent)
            await Task.Delay(Timeout.Infinite, cancellationToken);
        ThrowWhenRefused();
        return result;
    }

    public override InterceptionResult ConnectionOpening(DbConnection connection, ConnectionEventData eventData, InterceptionResult result)
    {
        Interlocked.Increment(ref asked);
        ThrowWhenRefused();
        return result;
    }

    private void ThrowWhenRefused()
    {
        if (State != LineState.Open)
            throw new NpgsqlException(ErrorText, new SocketException((int)SocketError.ConnectionRefused));
    }
}
