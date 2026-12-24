using ClinicHub.Application.Common.Access;

namespace ClinicHub.Application.Features.Foundation.Contract;

/// <summary>
/// What a module says at one of the foundation's places. The module implements the place's interface, and
/// <c>services.AddAnnouncer&lt;TPlace, TAnnouncer&gt;(line)</c> registers it at its line; the screen that gathers asks all of
/// them and names none. A module with nothing to say isn't registered.
/// </summary>
public interface IAnnouncer<in TQuestion, TAnswer>
{
    /// <summary>Only reads. Null counts as "couldn't answer"; nothing to say is an empty list.</summary>
    Task<IReadOnlyList<TAnswer>> AnnounceAsync(TQuestion question, CancellationToken cancellationToken);
}

/// <summary>For a place that asks nothing.</summary>
public sealed record NoQuestion
{
    public static readonly NoQuestion Value = new();
}

/// <summary>Reads a place.</summary>
public interface IPlaceReader
{
    /// <summary>
    /// Everyone who announces at <typeparamref name="TPlace"/>, in the order of <see cref="Part"/>, each built and asked on its
    /// own, one after another. One that throws, in its constructor too, or answers null gives a
    /// <see cref="Announced{T}.Failed"/> entry in its own place and the others stay; a cancelled request goes up. Nobody
    /// announces: empty. <paramref name="only"/> asks one line again.
    /// </summary>
    Task<IReadOnlyList<Announced<TAnswer>>> ReadAsync<TPlace, TQuestion, TAnswer>(TQuestion question, Part? only = null,
        CancellationToken cancellationToken = default) where TPlace : IAnnouncer<TQuestion, TAnswer>;

    /// <summary>The same for a place where modules announce by their name, not at a line of the screens: in the order of the names.</summary>
    Task<IReadOnlyList<AnnouncedByModule<TAnswer>>> ReadByModuleAsync<TPlace, TQuestion, TAnswer>(TQuestion question,
        CancellationToken cancellationToken = default) where TPlace : IAnnouncer<TQuestion, TAnswer>;
}

/// <param name="Failed">The module couldn't answer: the screen says "couldn't be shown" there, with "try again".</param>
public sealed record Announced<T>(Part Line, IReadOnlyList<T> Answers, bool Failed);

/// <inheritdoc cref="Announced{T}" />
public sealed record AnnouncedByModule<T>(string Module, IReadOnlyList<T> Answers, bool Failed);
