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
    IEnumerable<ICarrier> carriers,
    DeploymentSettings deployment,
    TimeProvider clock,
    ILogger<TemporarySending> logger) : ISending
{
    private static readonly string Waiting = StateNames.NameOf(SendState.Waiting);
    private static readonly string Unknown = StateNames.NameOf(SendState.Unknown);
    private static readonly SendAnswer NotAvailable = new(SendState.NotDelivered, FailureKind.NotAvailable);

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

    public async Task<SendAnswer> GetAsync(RequestKey key, CancellationToken cancellationToken = default)
    {
        RequestKeyGuard.Check(key);
        var row = await RowOf(key).Select(r => new { r.State, r.Failure, r.IsTrialAnswer }).SingleOrDefaultAsync(cancellationToken);
        if (row is null)
            return null;
        // Asked when this was a trial copy: a real one never says that it was sent
        if (row.IsTrialAnswer && !deployment.IsTrialCopy)
            return NotAvailable;
        return new SendAnswer(StateNames.Read<SendState>(row.State), StateNames.ReadOrNull<FailureKind>(row.Failure));
    }

    private async Task<(SendAnswer Answer, bool IsNew)> SendAsync(RequestKey key, string phone, string text, DateTime usefulUntil, bool isCode,
        CancellationToken cancellationToken)
    {
        RequestKeyGuard.Check(key);
        var request = new SendRequest
        {
            Module = key.Module,
            Key = key.Key,
            IsCode = isCode,
            State = Waiting,
            UsefulUntil = usefulUntil,
        };
        // Of two at the same moment the second waits for the end of the first one's transaction, then reads its state. Behind a
        // savepoint: a write that fails doesn't take the caller's transaction down with it
        if (!await transaction.RunAsync(token => rows.AddAsync(request, token), _ => true, cancellationToken))
            return (await GetAsync(key, cancellationToken), false);
        // The row is committed before the carrier hears of it: whatever happens then, the same key never sends again
        if (!afterCommit.IsInTransaction)
            return (await CarryAndKeepAsync(key, phone, text, usefulUntil), true);
        // The number and the text wait in memory only
        await afterCommit.AddAsync(_ => CarryAndKeepAsync(key, phone, text, usefulUntil));
        return (new SendAnswer(SendState.Waiting), true);
    }

    private IQueryable<SendRequest> RowOf(RequestKey key) =>
        db.SendRequests.AsNoTracking().Where(r => r.Module == key.Module && r.Key == key.Key);


    /// <summary>No token of the caller: once it is carried, its state is written, also when the caller has gone.</summary>
    private async Task<SendAnswer> CarryAndKeepAsync(RequestKey key, string phone, string text, DateTime usefulUntil)
    {
        var answer = await CarryAsync(phone, text, usefulUntil);
        var state = StateNames.NameOf(answer.State);
        var failure = StateNames.NameOf(answer.Failure);
        var isTrialAnswer = carrier is null && answer.State == SendState.Sent;
        var now = clock.GetUtcNow().UtcDateTime;
        // A round may have given it up in the meantime (SendingRound): what the carrier said is worth more
        await RowOf(key).Where(r => r.State == Waiting || r.State == Unknown)
            .ExecuteUpdateAsync(s => s
                .SetProperty(r => r.State, state)
                .SetProperty(r => r.Failure, failure)
                .SetProperty(r => r.IsTrialAnswer, isTrialAnswer)
                .SetProperty(r => r.UpdatedAt, now), CancellationToken.None);
        return answer;
    }

    private bool IsTooLate(DateTime usefulUntil) => usefulUntil <= clock.GetUtcNow().UtcDateTime;

    private async Task<SendAnswer> CarryAsync(string phone, string text, DateTime usefulUntil)
    {
        if (IsTooLate(usefulUntil))
            return new SendAnswer(SendState.TooLate);
        if (carrier is null)
            return deployment.IsTrialCopy
                ? new SendAnswer(SendState.Sent)
                : NotAvailable;
        using var limit = new CancellationTokenSource(ICarrier.Longest, clock);
        try
        {
            // Not waited for past its time either: it may never look at the token
            var answer = await carrier.CarryAsync(phone, text, limit.Token).WaitAsync(ICarrier.Longest, clock, CancellationToken.None);
            return new SendAnswer(answer.State, answer.Failure);
        }
        catch (Exception exception) when (exception is TimeoutException or OperationCanceledException)
        {
            logger.LogError("The carrier did not answer in time: {ExceptionType}", exception.GetType().FullName);
            return new SendAnswer(SendState.Unknown);
        }
        catch (Exception exception)
        {
            // The type only: the message may hold the number or the text
            logger.LogError("The carrier failed: {ExceptionType}", exception.GetType().FullName);
            return new SendAnswer(SendState.NotDelivered, FailureKind.Fault);
        }
        finally
        {
            await limit.EndAsync();
        }
    }
}
