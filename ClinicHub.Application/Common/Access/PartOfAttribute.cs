namespace ClinicHub.Application.Common.Access;

/// <summary>The feature a resource class of <see cref="Permissions"/>, or one permission of it, belongs to (the permission's own wins).</summary>
[AttributeUsage(AttributeTargets.Class | AttributeTargets.Field)]
public sealed class PartOfAttribute(Feature feature) : Attribute
{
    public Feature Feature { get; } = feature;
}
