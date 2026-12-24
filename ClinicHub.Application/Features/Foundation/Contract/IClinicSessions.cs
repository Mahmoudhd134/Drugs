namespace ClinicHub.Application.Features.Foundation.Contract;

/// <summary>
/// The working sessions of the clinic, for its day (<see cref="IClinicDay"/>): whoever keeps them announces them here. Nobody
/// announces: no session runs, and a day is the date in Cairo. One that fails: the day isn't guessed, the question fails.
/// </summary>
public interface IClinicSessions : IAnnouncer<SessionsOn, SessionSpan>, IByModule;

/// <param name="Day">The day the sessions began.</param>
public sealed record SessionsOn(DateOnly Day);

/// <param name="Start">UTC.</param>
/// <param name="End">UTC; null = it still runs. The module decides when one that nobody closed is over.</param>
public sealed record SessionSpan(DateTime Start, DateTime? End);
