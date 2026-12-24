namespace ClinicHub.Application.Common.Access;

/// <summary>
/// Whether a permission reads what a doctor wrote about a patient. Every permission says it, yes or no: the application doesn't start with one that doesn't, so
/// nobody gets such reading without anyone having thought of it.
/// </summary>
[AttributeUsage(AttributeTargets.Field)]
public sealed class MedicalContentAttribute(bool reads) : Attribute
{
    public bool Reads { get; } = reads;
}
