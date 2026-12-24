using ClinicHub.Application.Features.Foundation.Contract;

namespace ClinicHub.Application.Features.Foundation.Setup;

/// <param name="Line">The line's name as the SPA has it (<c>clinicProfile</c>).</param>
/// <param name="Failed">Its module couldn't answer.</param>
public sealed record SetupLineDto(string Line, IReadOnlyList<SetupLineState> Answers, bool Failed);
