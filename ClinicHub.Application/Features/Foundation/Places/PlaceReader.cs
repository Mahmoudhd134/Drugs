using ClinicHub.Application.Common.Abstractions;
using ClinicHub.Application.Common.Access;
using ClinicHub.Application.Features.Foundation.Contract;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;

namespace ClinicHub.Application.Features.Foundation.Places;

/// <summary>Asks the announcers registered at a place.</summary>
internal sealed class PlaceReader(IServiceProvider services, ITransactionRunner transactions, ILogger<PlaceReader> logger) : IPlaceReader
{
    public async Task<IReadOnlyList<Announced<TAnswer>>> ReadAsync<TPlace, TQuestion, TAnswer>(TQuestion question, Part? only = null,
        CancellationToken cancellationToken = default) where TPlace : IAnnouncer<TQuestion, TAnswer>
    {
        var announced = new List<Announced<TAnswer>>();
        // One after another: they share the scoped DbContext
        foreach (var announcer in services.GetServices<TPlace>().Where(a => only is null || a.Line == only).OrderBy(a => a.Line))
        {
            cancellationToken.ThrowIfCancellationRequested();
            try
            {
                var answers = await transactions.ReadAsync(token => announcer.AnnounceAsync(question, token), cancellationToken);
                announced.Add(new Announced<TAnswer>(announcer.Line, answers, Failed: false));
            }
            catch (Exception exception)
            {
                cancellationToken.ThrowIfCancellationRequested();
                logger.LogError(exception, "{Announcer} could not answer at {Place}", announcer.GetType().FullName, typeof(TPlace).Name);
                announced.Add(new Announced<TAnswer>(announcer.Line, [], Failed: true));
            }
        }
        return announced;
    }
}
