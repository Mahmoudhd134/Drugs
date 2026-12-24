using ClinicHub.Application.Common.Abstractions;
using ClinicHub.Application.Features.Operations.Contract;
using ClinicHub.Application.Features.Operations.Requests;
using ClinicHub.Domain.Common;
using ClinicHub.Domain.Operations;
using Microsoft.Extensions.DependencyInjection;

namespace ClinicHub.Application.Features.Operations.Temporary;

/// <summary>The answer until the mechanism exists; replacing it is one registration.</summary>
/// <remarks>
/// Saved apart from the caller's transaction: a failure is told after something went wrong, when that transaction may be
/// broken or about to roll back.
/// </remarks>
internal sealed class SavedOutcomes(IServiceScopeFactory scopes, IClinicContext clinic, TimeProvider clock) : IOutcomes
{
    public async Task ReportAsync(Outcome outcome, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(outcome.What) || outcome.What.Length > FieldLimits.CodeMaxLength)
            throw new ArgumentException($"An outcome's name must be 1-{FieldLimits.CodeMaxLength} characters.", nameof(outcome));
        var failure = outcome as Outcome.Failure;
        await using var scope = scopes.CreateAsyncScope();
        using var inClinic = clinic.ClinicId is { } clinicId ? scope.ServiceProvider.GetRequiredService<IClinicScope>().Use(clinicId) : null;
        var db = scope.ServiceProvider.GetRequiredService<IAppDbContext>();
        db.OutcomeReports.Add(new OutcomeReport
        {
            What = outcome.What,
            At = clock.GetUtcNow().UtcDateTime,
            Level = StateNames.NameOf(failure?.Level),
            Failure = StateNames.NameOf(failure?.Kind),
        });
        await db.SaveChangesAsync(cancellationToken);
    }
}
