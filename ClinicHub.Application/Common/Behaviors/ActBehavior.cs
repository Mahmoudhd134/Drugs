using System.Reflection;
using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Access;
using ClinicHub.Application.Features.Access.Authorization;
using ClinicHub.Application.Features.Access.Contract;
using ClinicHub.Application.Features.Foundation;
using MediatR;

namespace ClinicHub.Application.Common.Behaviors;

/// <summary>
/// Before validation: a command or query that declares its act (<see cref="IHasAct"/>) runs only when its caller may do it,
/// also when it is sent from inside the application. Anything else passes.
/// </summary>
public sealed class ActBehavior<TRequest, TResponse>(IActCheck check, IRunningActs running) : IPipelineBehavior<TRequest, TResponse>
    where TRequest : notnull
{
    // Once per request type
    private static readonly Act Declared = typeof(IHasAct).IsAssignableFrom(typeof(TRequest))
        ? (Act)typeof(TRequest).GetProperty(nameof(IHasAct.Act), BindingFlags.Public | BindingFlags.Static)?.GetValue(null)
          ?? throw new InvalidOperationException($"{typeof(TRequest).Name}.{nameof(IHasAct.Act)} must be a public static property with a value.")
        : null;

    public async Task<TResponse> Handle(TRequest request, RequestHandlerDelegate<TResponse> next,
        CancellationToken cancellationToken)
    {
        var answer = Declared is null ? new ActAnswer(ActVerdict.Yes) : await check.CheckAsync(Declared, cancellationToken);
        if (!answer.IsYes)
            return ResultFailure<TResponse>.From([ErrorOf(answer.Refusal)]);
        // Until its transaction ended. Also one without an act: what it sends or is sent from never answers for it
        using var act = running.Begin(typeof(TRequest).Name, Declared, isLimited: answer.Verdict == ActVerdict.YesOwnOnly);
        return await next(cancellationToken);
    }

    private static Error ErrorOf(ActRefusal? refusal) => refusal switch
    {
        ActRefusal.Clinic => AccessErrors.ClinicSuspended,
        ActRefusal.Account => AccessErrors.NoAccess,
        ActRefusal.Release => FoundationErrors.NotReleased,
        ActRefusal.Feature => AccessErrors.FeatureClosed,
        _ => CommonErrors.Forbidden,
    };
}
