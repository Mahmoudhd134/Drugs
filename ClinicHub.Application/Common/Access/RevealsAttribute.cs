namespace ClinicHub.Application.Common.Access;

/// <summary>What a permission shows that whoever gives it is warned about.</summary>
[AttributeUsage(AttributeTargets.Field)]
public sealed class RevealsAttribute(Revealed what) : Attribute
{
    public Revealed What { get; } = what;
}

public enum Revealed
{
    Money,
    Staff,
    DataDownload,
}
