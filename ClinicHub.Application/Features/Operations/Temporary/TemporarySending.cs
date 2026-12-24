using ClinicHub.Application.Common.Abstractions;
using ClinicHub.Application.Common.Settings;
using ClinicHub.Application.Features.Operations.Contract;
using ClinicHub.Application.Features.Operations.Requests;
using ClinicHub.Domain.Operations;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace ClinicHub.Application.Features.Operations.Temporary;

/// <summary>The answer until the mechanism exists; replacing it is one registration.</summary>
internal sealed class TemporarySending(
    IAppDbContext db,
    IRequestRows rows,
    ITransactionRunner transaction,
    IAfterCommit afterCommit,
    IClinicContext clinic,
    IClinicScope clinicScope,
    IEnumerable<ICarrier> carriers,
    DeploymentSettings deployment,
    TimeProvider clock,
    ILogger<TemporarySending> logger) : ISending
{
    private readonly ICarrier carrier = carriers.LastOrDefault();

    public async Task<SendAnswer> SendAsync(CodeToSend code, CancellationToken cancellationToken = default)
    {
        var (answer, isNew) = await SendAsync(code.Key, code.Phone, code.Code, code.UsefulUntil, isCode: true, cancellationToken);
        // Shown instead of being carried, also when that comes after the commit: the screen hears only this answer. Only to
        // the request that made it: the code of a repeated one was never sent
        var isShown = isNew && carrier is null && deployment.IsTrialCopy && answer.State is (SendState.Sent or SendState.Waiting) && !IsTooLate(code.UsefulUntil);
        return isShown ? answer with { CodeForScreen = code.Code } : answer;
    }

    public async Task<SendAnswer> SendAsync(MessageToSend message, CancellationToken cancellationToken = default) =>
        (await SendAsync(message.Key, message.Phone, message.Text, message.UsefulUntil, isCode: false, cancellationToken)).Answer;

    private async Task<(SendAnswer Answer, bool IsNew)> SendAsync(RequestKey key, string phone, string text, DateTime usefulUntil, bool isCode,
        CancellationToken cancellationToken)
    {
        RequestKeyGuard.Check(key);
        var request = new SendRequest
        {
            Module = key.Module,
            Key = key.Key,
            IsCode = isCode,
            State = StateNames.NameOf(SendState.Waiting),
            UsefulUntil = usefulUntil,
        };
        if (!afterCommit.IsInTransaction)
            // One of its own, so the same key at the same moment waits for the end of the first one, then reads its state
            return await transaction.RunAsync(async token =>
                await rows.AddAsync(request, token)
                    ? (await CarryAndKeepAsync(key, phone, text, usefulUntil, token), true)
                    : (await StateOfAsync(key, token), false), _ => true, cancellationToken);

        if (!await rows.AddAsync(request, cancellationToken))
            return (await StateOfAsync(key, cancellationToken), false);
        // The number and the text wait in memory only
        var clinicId = clinic.ClinicId;
        await afterCommit.AddAsync(async token =>
        {
            // The commit may come after the block that had set the clinic
            using var inClinic = clinicId is { } id ? clinicScope.Use(id) : null;
            await CarryAndKeepAsync(key, phone, text, usefulUntil, token);
        });
        return (new SendAnswer(SendState.Waiting), true);
    }

    private IQueryable<SendRequest> RowOf(RequestKey key) =>
        db.SendRequests.AsNoTracking().Where(r => r.Module == key.Module && r.Key == key.Key);

    private async Task<SendAnswer> StateOfAsync(RequestKey key, CancellationToken cancellationToken)
    {
        var row = await RowOf(key).Select(r => new { r.State, r.Failure }).SingleAsync(cancellationToken);
        return new SendAnswer(StateNames.Read<SendState>(row.State), StateNames.ReadOrNull<FailureKind>(row.Failure));
    }

    private async Task<SendAnswer> CarryAndKeepAsync(RequestKey key, string phone, string text, DateTime usefulUntil, CancellationToken cancellationToken)
    {
        var answer = await CarryAsync(phone, text, usefulUntil, cancellationToken);
        var state = StateNames.NameOf(answer.State);
        var failure = StateNames.NameOf(answer.Failure);
        await RowOf(key).ExecuteUpdateAsync(s => s.SetProperty(r => r.State, state).SetProperty(r => r.Failure, failure), cancellationToken);
        return answer;
    }

    private bool IsTooLate(DateTime usefulUntil) => usefulUntil <= clock.GetUtcNow().UtcDateTime;

    private async Task<SendAnswer> CarryAsync(string phone, string text, DateTime usefulUntil, CancellationToken cancellationToken)
    {
        if (IsTooLate(usefulUntil))
            return new SendAnswer(SendState.TooLate);
        if (carrier is null)
            return deployment.IsTrialCopy
                ? new SendAnswer(SendState.Sent)
                : new SendAnswer(SendState.NotDelivered, FailureKind.NotAvailable);
        try
        {
            var answer = await carrier.CarryAsync(phone, text, cancellationToken);
            return new SendAnswer(answer.State, answer.Failure);
        }
        catch (Exception exception) when (!cancellationToken.IsCancellationRequested)
        {
            // The type only: the message may hold the number or the text
            logger.LogError("The carrier failed: {ExceptionType}", exception.GetType().FullName);
            return new SendAnswer(SendState.NotDelivered, FailureKind.Fault);
        }
    }
}
