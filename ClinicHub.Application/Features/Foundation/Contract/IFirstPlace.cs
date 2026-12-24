namespace ClinicHub.Application.Features.Foundation.Contract;

/// <summary>The place every clinic has from the moment it is made.</summary>
public interface IFirstPlace
{
    /// <summary>Makes the current clinic's place, in the caller's transaction, unless it is there.</summary>
    Task MakeAsync(CancellationToken cancellationToken = default);
}
