namespace ClinicHub.Domain.Common;

/// <summary>
/// A row of one clinic, or of none (the platform's own). Unlike <see cref="IClinicOrShared"/>, a row with no clinic is seen
/// only when no clinic is in context. <c>AppDbContext</c> filters it to exactly the current clinic, or to none.
/// </summary>
public interface IClinicOrNone
{
    int? ClinicId { get; set; }
}
