using System.Data.Common;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace ClinicHub.Infrastructure.Database;

/// <summary>The migrations need PostgreSQL 15 (a unique index with <c>NULLS NOT DISTINCT</c>); an older server would stop them with a bare syntax error.</summary>
public static class DatabaseVersion
{
    private static readonly Version Oldest = new(15, 0);

    /// <summary>Before migrating: throws when the server is too old. One that doesn't answer is left to the migration, which says why.</summary>
    public static async Task CheckAsync(AppDbContext db, CancellationToken cancellationToken = default)
    {
        var address = db.Database.GetConnectionString();
        // On a new server the application's own database doesn't exist yet
        var version = await AskAsync(address, cancellationToken)
                      ?? await AskAsync(new NpgsqlConnectionStringBuilder(address) { Database = "postgres" }.ConnectionString, cancellationToken);
        if (version is not null)
            Check(version);
    }

    internal static void Check(Version version)
    {
        if (version < Oldest)
            throw new InvalidOperationException($"This application needs PostgreSQL {Oldest.Major} or newer, and the server has {version}: update PostgreSQL. Nothing was changed in the database.");
    }

    private static async Task<Version> AskAsync(string address, CancellationToken cancellationToken)
    {
        try
        {
            await using var connection = new NpgsqlConnection(address);
            await connection.OpenAsync(cancellationToken);
            return connection.PostgreSqlVersion;
        }
        catch (DbException)
        {
            return null;
        }
    }
}
