namespace ClinicHub.Application.Features.Operations.Contract;

/// <summary>
/// The mark a module puts on a request: the same one twice, also at the same moment, is one request, and both get its state.
/// Counted per clinic and per module.
/// </summary>
/// <param name="Module">The asking module's name.</param>
/// <param name="Key">
/// What is asked and for which thing, not when: <c>booking-reminder:12</c>. A booking that moves replaces its timed request under the same
/// key, also when its reminder went out already: it is then done again at the new time. One that is cancelled cancels it (<see cref="ITimedRequests"/>).
/// Never a phone, a name or a text.
/// </param>
public sealed record RequestKey(string Module, string Key);
