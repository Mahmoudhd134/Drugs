using ClinicHub.Application.Common.Abstractions;
using ClinicHub.Application.Common.Access;
using ClinicHub.Application.Features.Access.Contract;
using ClinicHub.Application.Features.Foundation.Contract;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;

namespace ClinicHub.Application.Features.Foundation.Places;

/// <summary>Asks the announcers registered at a place (<see cref="AnnouncerSetup"/>).</summary>
internal sealed class PlaceReader(
    IServiceProvider services,
    IServiceProviderIsService registered,
    IEnumerable<AnnouncerLine> lines,
    ITransactionRunner transactions,
    ILogger<PlaceReader> logger) : IPlaceReader
{
    public async Task<IReadOnlyList<Announced<TAnswer>>> ReadAsync<TPlace, TQuestion, TAnswer>(TQuestion question, Part? only = null,
        CancellationToken cancellationToken = default) where TPlace : IAnnouncer<TQuestion, TAnswer>, IAtSetupLine
    {
        var announced = new List<Announced<TAnswer>>();
        // One after another: they share the scoped DbContext
        foreach (var (line, announcer) in LinesOf<TPlace, Part>().Where(l => only is null || l.Line == only).OrderBy(l => l.Line))
        {
            if (!await MaySeeAsync(announcer, cancellationToken))
                continue;
            var answers = await AskAsync<TPlace, TQuestion, TAnswer>(announcer, question, cancellationToken);
            announced.Add(new Announced<TAnswer>(line, answers ?? [], Failed: answers is null));
        }
        return announced;
    }

    public async Task<IReadOnlyList<AnnouncedByModule<TAnswer>>> ReadByModuleAsync<TPlace, TQuestion, TAnswer>(TQuestion question, string only = null,
        CancellationToken cancellationToken = default) where TPlace : IAnnouncer<TQuestion, TAnswer>, IByModule
    {
        var announced = new List<AnnouncedByModule<TAnswer>>();
        foreach (var (module, announcer) in LinesOf<TPlace, string>().Where(l => only is null || l.Line == only).OrderBy(l => l.Line, StringComparer.Ordinal))
        {
            if (!await MaySeeAsync(announcer, cancellationToken))
                continue;
            var answers = await AskAsync<TPlace, TQuestion, TAnswer>(announcer, question, cancellationToken);
            announced.Add(new AnnouncedByModule<TAnswer>(module, answers ?? [], Failed: answers is null));
        }
        return announced;
    }

    /// <summary>Asked before the announcer is built, so that whoever may not see it doesn't hear that it failed either.</summary>
    private async Task<bool> MaySeeAsync(AnnouncerLine announcer, CancellationToken cancellationToken) =>
        announcer.SeenBy is null || (await services.GetRequiredService<IActCheck>().CheckAsync(announcer.SeenBy, cancellationToken)).IsYes;

    private List<(TLine Line, AnnouncerLine Announcer)> LinesOf<TPlace, TLine>()
    {
        // Registered after the check at the start: missing from the screen, and no reason to keep the others from it
        if (registered.IsService(typeof(TPlace)))
            logger.LogError("An announcer at {Place} is registered without its line or its module's name, so it is never asked", typeof(TPlace).Name);
        return lines.Where(l => l.Place == typeof(TPlace)).Select(l => ((TLine)l.Line, l)).ToList();
    }

    /// <summary>Null when it couldn't answer. Built here too, so that a constructor that throws is its own failure alone.</summary>
    private async Task<IReadOnlyList<TAnswer>> AskAsync<TPlace, TQuestion, TAnswer>(AnnouncerLine announcer, TQuestion question,
        CancellationToken cancellationToken) where TPlace : IAnnouncer<TQuestion, TAnswer>
    {
        cancellationToken.ThrowIfCancellationRequested();
        try
        {
            return await transactions.ReadAsync(token => services.GetRequiredKeyedService<TPlace>(announcer.Line).AnnounceAsync(question, token), cancellationToken)
                   ?? throw new InvalidOperationException("It answered null.");
        }
        catch (Exception exception)
        {
            cancellationToken.ThrowIfCancellationRequested();
            logger.LogError(exception, "{Announcer} could not answer at {Place}", announcer.Announcer.FullName, typeof(TPlace).Name);
            return null;
        }
    }
}
