namespace ClinicHub.Application.Features.Operations.Contract;

/// <summary>
/// The mark a module puts on a request: the same one twice, also at the same moment, is one request, and both get its state.
/// Counted per clinic and per module.
/// </summary>
/// <param name="Module">The asking module's name.</param>
/// <param name="Key">e.g. <c>booking-reminder:12</c>. Never a phone, a name or a text.</param>
public sealed record RequestKey(string Module, string Key);
