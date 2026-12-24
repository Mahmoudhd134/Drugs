using ClinicHub.Application.Common.Access;
using ClinicHub.Application.Features.Foundation.Contract;
using Microsoft.Extensions.DependencyInjection;

namespace ClinicHub.Application.Features.Foundation.Places;

/// <summary>One announcer at a place: what <see cref="PlaceReader"/> goes by, so each is built on its own and its line is known when it can't be.</summary>
/// <param name="Line">A <see cref="Part"/>, or the module's name.</param>
internal sealed record AnnouncerLine(Type Place, object Line, Type Announcer);

/// <summary>How a module's announcer is registered (in <c>AddApplication</c>). Every mistake throws there, when the application starts.</summary>
public static class AnnouncerSetup
{
    /// <summary>At a line of the setup page.</summary>
    public static IServiceCollection AddAnnouncer<TPlace, TAnnouncer>(this IServiceCollection services, Part line)
        where TPlace : class where TAnnouncer : class, TPlace
    {
        if (!Enum.IsDefined(line) || line <= Part.Setup)
            throw new InvalidOperationException($"{typeof(TAnnouncer).Name}: {line} is no line of the setup page.");
        return Add<TPlace, TAnnouncer>(services, line);
    }

    /// <summary>By the module's name, at a place read that way (<see cref="IUsedIn"/>).</summary>
    public static IServiceCollection AddAnnouncer<TPlace, TAnnouncer>(this IServiceCollection services, string module)
        where TPlace : class where TAnnouncer : class, TPlace
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(module);
        return Add<TPlace, TAnnouncer>(services, module);
    }

    /// <summary>Refuses an announcer registered as any other service: no reader would ever ask it.</summary>
    internal static void CheckAnnouncers(this IServiceCollection services)
    {
        if (services.FirstOrDefault(s => !s.IsKeyedService && IsPlace(s.ServiceType)) is { } plain)
            throw PastTheSetup(plain.ServiceType);
    }

    internal static InvalidOperationException PastTheSetup(Type place) =>
        new($"An announcer at {place.Name} is registered without its line: use {nameof(AnnouncerSetup)}.{nameof(AddAnnouncer)}.");

    private static bool IsPlace(Type type) =>
        type.IsInterface && type.GetInterfaces().Any(i => i.IsGenericType && i.GetGenericTypeDefinition() == typeof(IAnnouncer<,>));

    private static IServiceCollection Add<TPlace, TAnnouncer>(IServiceCollection services, object line)
        where TPlace : class where TAnnouncer : class, TPlace
    {
        if (!IsPlace(typeof(TPlace)))
            throw new InvalidOperationException($"{typeof(TPlace).Name} is no place to announce at.");
        var other = services.Where(s => !s.IsKeyedService).Select(s => s.ImplementationInstance).OfType<AnnouncerLine>()
            .FirstOrDefault(a => a.Place == typeof(TPlace) && a.Line.Equals(line));
        if (other is not null)
            throw new InvalidOperationException(
                $"{other.Announcer.Name} and {typeof(TAnnouncer).Name}: two announcers at {typeof(TPlace).Name} for {line}.");
        return services.AddKeyedScoped<TPlace, TAnnouncer>(line)
            .AddSingleton(new AnnouncerLine(typeof(TPlace), line, typeof(TAnnouncer)));
    }
}
