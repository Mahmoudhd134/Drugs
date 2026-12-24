using ClinicHub.Application.Common.Access;
using ClinicHub.Application.Features.Access.Contract;
using ClinicHub.Application.Features.Foundation.Contract;
using Microsoft.Extensions.DependencyInjection;

namespace ClinicHub.Application.Features.Foundation.Places;

/// <summary>One announcer at a place: what <see cref="PlaceReader"/> goes by, so each is built on its own and its line is known when it can't be.</summary>
/// <param name="Line">A <see cref="Part"/>, or the module's name.</param>
/// <param name="SeenBy">Whoever may do this act sees it; null = everyone who reads the place.</param>
internal sealed record AnnouncerLine(Type Place, object Line, Type Announcer, Act SeenBy = null);

/// <summary>
/// How a module's announcer is registered (in <c>AddApplication</c>): with a line or with the module's name, as the place says. Every mistake
/// throws there, when the application starts.
/// </summary>
public static class AnnouncerSetup
{
    /// <summary>At a line of the setup page, at a place of <see cref="IAtSetupLine"/>.</summary>
    /// <param name="seenBy">Needed at a place of <see cref="ISeenBySome"/>: the act of whoever sees it.</param>
    public static IServiceCollection AddAnnouncer<TPlace, TAnnouncer>(this IServiceCollection services, Part line, Act seenBy = null)
        where TPlace : class where TAnnouncer : class, TPlace
    {
        if (!typeof(IAtSetupLine).IsAssignableFrom(typeof(TPlace)))
            throw new InvalidOperationException($"{typeof(TAnnouncer).Name}: at {typeof(TPlace).Name} a module announces by its name, not at a line ({line}).");
        if (!Enum.IsDefined(line) || line <= Part.Setup)
            throw new InvalidOperationException($"{typeof(TAnnouncer).Name}: {line} is no line of the setup page.");
        return Add<TPlace, TAnnouncer>(services, line, seenBy);
    }

    /// <summary>By the module's own name, at a place of <see cref="IByModule"/>.</summary>
    /// <param name="seenBy">Needed at a place of <see cref="ISeenBySome"/>: the act of whoever sees it.</param>
    public static IServiceCollection AddAnnouncer<TPlace, TAnnouncer>(this IServiceCollection services, string module, Act seenBy = null)
        where TPlace : class where TAnnouncer : class, TPlace
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(module);
        if (!typeof(IByModule).IsAssignableFrom(typeof(TPlace)))
            throw new InvalidOperationException($"{typeof(TAnnouncer).Name}: at {typeof(TPlace).Name} a module announces at its line of the setup page, not by a name ({module}).");
        return Add<TPlace, TAnnouncer>(services, module, seenBy);
    }

    /// <summary>Refuses an announcer registered as any other service: no reader would ever ask it.</summary>
    internal static void CheckAnnouncers(this IServiceCollection services)
    {
        var known = LinesIn(services).ToList();
        if (services.FirstOrDefault(s => IsPlace(s.ServiceType)
                && !(s.IsKeyedService && known.Any(a => a.Place == s.ServiceType && a.Line.Equals(s.ServiceKey)))) is { } plain)
            throw new InvalidOperationException(
                $"An announcer at {plain.ServiceType.Name} is registered without its line or its module's name: use {nameof(AnnouncerSetup)}.{nameof(AddAnnouncer)}.");
    }

    private static IEnumerable<AnnouncerLine> LinesIn(IServiceCollection services) =>
        services.Where(s => !s.IsKeyedService).Select(s => s.ImplementationInstance).OfType<AnnouncerLine>();

    private static bool IsPlace(Type type) =>
        type.IsInterface && type.GetInterfaces().Any(i => i.IsGenericType && i.GetGenericTypeDefinition() == typeof(IAnnouncer<,>));

    private static IServiceCollection Add<TPlace, TAnnouncer>(IServiceCollection services, object line, Act seenBy)
        where TPlace : class where TAnnouncer : class, TPlace
    {
        if (!IsPlace(typeof(TPlace)))
            throw new InvalidOperationException($"{typeof(TPlace).Name} is no place to announce at.");
        if (typeof(ISeenBySome).IsAssignableFrom(typeof(TPlace)) && seenBy?.Who is null)
            throw new InvalidOperationException($"{typeof(TAnnouncer).Name}: at {typeof(TPlace).Name} it must be said who sees it ({line}).");
        if (seenBy?.Fault() is { } fault)
            throw new InvalidOperationException($"{typeof(TAnnouncer).Name}: at {typeof(TPlace).Name} who sees it {fault} ({line}), so nobody would.");
        if (LinesIn(services).FirstOrDefault(a => a.Place == typeof(TPlace) && a.Line.Equals(line)) is { } other)
            throw new InvalidOperationException(
                $"{other.Announcer.Name} and {typeof(TAnnouncer).Name}: two announcers at {typeof(TPlace).Name} for {line}.");
        return services.AddKeyedScoped<TPlace, TAnnouncer>(line)
            .AddSingleton(new AnnouncerLine(typeof(TPlace), line, typeof(TAnnouncer), seenBy));
    }
}
