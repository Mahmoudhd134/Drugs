using ClinicHub.Application.Common.Abstractions;
using ClinicHub.Application.Features.Operations.SelfCheck;
using ClinicHub.Infrastructure.Database;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace ClinicHub.Infrastructure.Operations;

/// <summary>The one row of <c>SelfCheck</c>. A context of its own for each try: one that hangs never holds the next.</summary>
public sealed class CheckedData(IServiceScopeFactory scopes, TimeProvider clock) : ICheckedPart
{
    public CheckedPart Part => CheckedPart.Data;

    public async Task TryAsync(CancellationToken cancellationToken)
    {
        await using var scope = scopes.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var value = Guid.NewGuid();

        // The row stays locked until the commit, so another running copy can't change it before it is read back
        var read = await scope.ServiceProvider.GetRequiredService<ITransactionRunner>().RunAsync(async token =>
        {
            await db.Database.ExecuteSqlAsync($"""
                INSERT INTO "SelfCheck" ("Id", "Value", "At") VALUES (1, {value}, {clock.GetUtcNow().UtcDateTime})
                ON CONFLICT ("Id") DO UPDATE SET "Value" = EXCLUDED."Value", "At" = EXCLUDED."At"
                """, token);
            return await db.SelfCheck.AsNoTracking().Select(row => row.Value).SingleAsync(token);
        }, _ => true, cancellationToken);
        if (read != value)
            throw new InvalidOperationException("The self-check's row isn't what was written.");
    }
}
