using Npgsql;

namespace ClinicHub.IntegrationTests.Harness.Databases;

/// <summary>Every table of a test database as text, for "it is in no table" and "no other table changed": a new table or column is covered by itself.</summary>
public sealed class EveryTable(string connectionString)
{
    private readonly string connectionString = DatabaseGuard.Ensure(connectionString);

    /// <summary>The tables with a row that holds <paramref name="text"/> in any column. Give a text without quotes, backslashes or commas (a row is read as PostgreSQL writes it).</summary>
    public async Task<List<string>> HoldingAsync(string text)
    {
        var holding = new List<string>();
        await foreach (var (table, found) in EachAsync<bool>("""SELECT EXISTS (SELECT 1 FROM "{0}" t WHERE strpos(t::text, @text) > 0)""", text))
            if (found)
                holding.Add(table);
        return holding;
    }

    /// <summary>A mark of each table's whole content: equal before and after means nothing in it changed.</summary>
    public async Task<Dictionary<string, string>> ContentsAsync()
    {
        var contents = new Dictionary<string, string>();
        await foreach (var (table, mark) in EachAsync<string>("""SELECT count(*) || ' ' || coalesce(md5(string_agg(md5(t::text), '' ORDER BY md5(t::text))), '') FROM "{0}" t"""))
            contents[table] = mark;
        return contents;
    }

    private async IAsyncEnumerable<(string Table, T Value)> EachAsync<T>(string sql, string text = "")
    {
        await using var connection = new NpgsqlConnection(connectionString);
        await connection.OpenAsync();
        var tables = new List<string>();
        await using (var list = new NpgsqlCommand("SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename", connection))
        await using (var reader = await list.ExecuteReaderAsync())
            while (await reader.ReadAsync())
                tables.Add(reader.GetString(0));
        foreach (var table in tables)
        {
            await using var command = new NpgsqlCommand(string.Format(sql, table), connection);
            command.Parameters.AddWithValue("text", text);
            yield return (table, (T)await command.ExecuteScalarAsync());
        }
    }
}
