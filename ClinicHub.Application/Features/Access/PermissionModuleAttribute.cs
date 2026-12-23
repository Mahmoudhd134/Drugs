namespace ClinicHub.Application.Features.Access;

/// <summary>
/// The module a resource class of <see cref="Permissions"/> belongs to (<c>catalog</c>, <c>prescription</c>…):
/// a grouping for the catalog and the role editor only; keys stay <c>resource.action</c>.
/// </summary>
[AttributeUsage(AttributeTargets.Class)]
public sealed class PermissionModuleAttribute(string module) : Attribute
{
    public string Module { get; } = module;
}
