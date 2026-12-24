using System.Text.Json.Serialization;

namespace ClinicHub.Application.Features.Foundation.Contract;

/// <summary>What a clinic chose for its look.</summary>
public interface IClinicLooks
{
    /// <summary>
    /// By id, because a context answer is built before the request acts in that clinic. Null when it chose nothing. Whoever asks
    /// has checked that the caller may enter the clinic, and that it is a trial one.
    /// </summary>
    Task<ChosenLook> GetAsync(int clinicId, CancellationToken cancellationToken = default);
}

/// <summary>The choice only, never the shades worked out from it. A null member is left out of an answer.</summary>
/// <param name="Theme">The ready-made look's name, e.g. <c>nasim</c>.</param>
/// <param name="Color"><c>#RRGGBB</c>; null = the look's own colour.</param>
/// <param name="LogoId">Read at <c>GET /clinic-look/logo/{id}</c>; null = the first letter of the clinic's name.</param>
public sealed record ChosenLook(
    string Theme,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] string Color,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] Guid? LogoId);
