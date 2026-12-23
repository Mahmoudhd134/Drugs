using ClinicHub.Application.Common.Access;

namespace ClinicHub.Application.Features.Foundation.Contract;

/// <summary>
/// What a module says at one of the foundation's places. The module implements the place's interface and registers it; the
/// screen that gathers asks all of them and names none. A module with nothing to say isn't registered.
/// </summary>
public interface IAnnouncer<in TQuestion, TAnswer>
{
    /// <summary>The module's line on the setup page: its place in the fixed order, and its name when it can't answer.</summary>
    Part Line { get; }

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
    /// Everyone who announces at <typeparamref name="TPlace"/>, in the order of <see cref="Part"/>, asked one after another.
    /// One that throws gives a <see cref="Announced{T}.Failed"/> entry in its own place and the others stay; a cancelled
    /// request goes up. Nobody announces: empty. <paramref name="only"/> asks one line again.
    /// </summary>
    Task<IReadOnlyList<Announced<TAnswer>>> ReadAsync<TPlace, TQuestion, TAnswer>(TQuestion question, Part? only = null,
        CancellationToken cancellationToken = default) where TPlace : IAnnouncer<TQuestion, TAnswer>;
}

/// <param name="Failed">The module couldn't answer: the screen says "couldn't be shown" there, with "try again".</param>
public sealed record Announced<T>(Part Line, IReadOnlyList<T> Answers, bool Failed);
