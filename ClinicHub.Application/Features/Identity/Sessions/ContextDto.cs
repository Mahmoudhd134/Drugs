using System.Text.Json.Serialization;
using ClinicHub.Application.Features.Foundation.Contract;
using ClinicHub.Domain.Identity;

namespace ClinicHub.Application.Features.Identity.Sessions;

/// <summary>
/// A context the user can act in: <c>{ type: "clinic", clinicId, clinicName, isTemplate, roles }</c> or
/// <c>{ type: "platform" }</c>. A trial clinic also has <c>isTrial: true</c>; the field is left out everywhere else.
/// <see cref="Look"/>: only in the context the user is in, never in a list of contexts.
/// </summary>
public record ContextDto(
    string Type,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] int? ClinicId,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] string ClinicName,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] bool? IsTemplate,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] List<string> Roles,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingDefault)] bool IsTrial = false,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] ChosenLook Look = null)
{
    /// <param name="roles">The user's role names there (none in the template clinic).</param>
    public static ContextDto ForClinic(int clinicId, string clinicName, bool isTemplate, List<string> roles, bool isTrial = false) =>
        new(ContextTypes.Clinic, clinicId, clinicName, isTemplate, roles, isTrial);

    public static readonly ContextDto Platform = new(ContextTypes.Platform, null, null, null, null);

    public bool Matches(string type, int? clinicId) =>
        Type == type && (type != ContextTypes.Clinic || ClinicId == clinicId);
}
