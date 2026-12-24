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
    IEnumerable<ICarrier> carriers,
    DeploymentSettings deployment,
    TimeProvider clock,
    ILogger<TemporarySending> logger) : ISending
{
    private readonly ICarrier carrier = carriers.LastOrDefault();

    public async Task<SendAnswer> SendAsync(CodeToSend code, CancellationToken cancellationToken = default)
    {
        var (answer, isNew) = await SendAsync(code.Key, code.Phone, code.Code, code.UsefulUntil, isCode: true, cancellationToken);
        // Shown instead of being carried. Only to the request that made it: the code of a repeated one was never sent
        return isNew && carrier is null && answer.State == SendState.Sent ? answer with { CodeForScreen = code.Code } : answer;
    }

    public async Task<SendAnswer> SendAsync(MessageToSend message, CancellationToken cancellationToken = default) =>
        (await SendAsync(message.Key, message.Phone, message.Text, message.UsefulUntil, isCode: false, cancellationToken)).Answer;

    /// <summary>In one transaction, so the same key at the same moment waits for the end of the first one, then reads its state.</summary>
    private Task<(SendAnswer Answer, bool IsNew)> SendAsync(RequestKey key, string phone, string text, DateTime usefulUntil, bool isCode,
        CancellationToken cancellationToken)
    {
        RequestKeyGuard.Check(key);
        return transaction.RunAsync(async token =>
        {
            var isNew = await rows.AddAsync(new SendRequest
            {
                Module = key.Module,
                Key = key.Key,
                IsCode = isCode,
                State = StateNames.NameOf(SendState.Waiting),
                UsefulUntil = usefulUntil,
            }, token);
            var row = db.SendRequests.AsNoTracking().Where(r => r.Module == key.Module && r.Key == key.Key);
            if (!isNew)
            {
                var first = await row.Select(r => new { r.State, r.Failure }).SingleAsync(token);
                return (new SendAnswer(StateNames.Read<SendState>(first.State), StateNames.ReadOrNull<FailureKind>(first.Failure)), false);
            }

            var answer = await CarryAsync(phone, text, usefulUntil, token);
            var state = StateNames.NameOf(answer.State);
            var failure = StateNames.NameOf(answer.Failure);
            await row.ExecuteUpdateAsync(s => s.SetProperty(r => r.State, state).SetProperty(r => r.Failure, failure), token);
            return (answer, true);
        }, _ => true, cancellationToken);
    }

    private async Task<SendAnswer> CarryAsync(string phone, string text, DateTime usefulUntil, CancellationToken cancellationToken)
    {
        if (usefulUntil <= clock.GetUtcNow().UtcDateTime)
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
