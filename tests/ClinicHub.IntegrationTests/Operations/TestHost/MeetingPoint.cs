using System.Data.Common;
using ClinicHub.IntegrationTests.Access;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;

namespace ClinicHub.IntegrationTests.Operations.TestHost;

/// <summary>"At the same moment", forced: the first command of each caller on a table waits until the others are there too.</summary>
public sealed class MeetingPoint : DbCommandInterceptor
{
    private volatile Meeting meeting;

    /// <summary>From now on, the first <paramref name="callers"/> callers (database contexts) meet at their first command on <paramref name="table"/>.</summary>
    public Meeting Expect(string table, int callers) => meeting = new Meeting(table, callers);

    public override async ValueTask<InterceptionResult<int>> NonQueryExecutingAsync(DbCommand command, CommandEventData eventData,
        InterceptionResult<int> result, CancellationToken cancellationToken = default)
    {
        await ArriveAsync(command, eventData.Context);
        return result;
    }

    public override async ValueTask<InterceptionResult<DbDataReader>> ReaderExecutingAsync(DbCommand command, CommandEventData eventData,
        InterceptionResult<DbDataReader> result, CancellationToken cancellationToken = default)
    {
        await ArriveAsync(command, eventData.Context);
        return result;
    }

    public override async ValueTask<InterceptionResult<object>> ScalarExecutingAsync(DbCommand command, CommandEventData eventData,
        InterceptionResult<object> result, CancellationToken cancellationToken = default)
    {
        await ArriveAsync(command, eventData.Context);
        return result;
    }

    private Task ArriveAsync(DbCommand command, DbContext caller) => meeting?.ArriveAsync(command.CommandText, caller) ?? Task.CompletedTask;
}

public sealed class Meeting(string table, int callers)
{
    private readonly HashSet<DbContext> arrived = [];
    private readonly TaskCompletionSource everyone = new(TaskCreationOptions.RunContinuationsAsynchronously);

    /// <summary>Everyone is there. A test asserts it, or its calls may never have met.</summary>
    public Task Held => everyone.Task;

    public Task ArriveAsync(string sql, DbContext caller)
    {
        if (everyone.Task.IsCompleted || !sql.Contains($"\"{table}\"", StringComparison.Ordinal))
            return Task.CompletedTask;
        lock (arrived)
            if (arrived.Add(caller) && arrived.Count == callers)
                everyone.TrySetResult();
        return everyone.Task.WaitAsync(OperationsKit.Patience, $"{callers} callers to meet at {table}");
    }
}
