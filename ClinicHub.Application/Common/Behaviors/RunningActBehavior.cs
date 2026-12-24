using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Access.Authorization;
using ClinicHub.Application.Features.Access.Contract;
using MediatR;

namespace ClinicHub.Application.Common.Behaviors;

/// <summary>
/// The closest to the handler, so inside the command's transaction: a handler that ended well but forgot what its act asks of it (<see cref="IRunningAct"/>) throws
/// here, and what it saved is rolled back. A failed result isn't checked.
/// </summary>
public sealed class RunningActBehavior<TRequest, TResponse>(IRunningActs running) : IPipelineBehavior<TRequest, TResponse>
    where TRequest : notnull
{
    public async Task<TResponse> Handle(TRequest request, RequestHandlerDelegate<TResponse> next,
        CancellationToken cancellationToken)
    {
        running.HandlerStarts();
        var response = await next(cancellationToken);
        if (response is not Result { IsSuccess: false })
            running.HandlerSucceeded();
        return response;
    }
}
