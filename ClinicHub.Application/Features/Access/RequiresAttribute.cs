namespace ClinicHub.Application.Features.Access;

/// <summary>The permissions a permission is useless without (e.g. editing a drug needs opening it).</summary>
[AttributeUsage(AttributeTargets.Field)]
public sealed class RequiresAttribute(params string[] permissions) : Attribute
{
    public IReadOnlyList<string> Permissions { get; } = permissions;
}
