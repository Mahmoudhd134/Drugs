namespace ClinicHub.Application.Features.Platform.Contract;

/// <summary>Whether work may go on in the current clinic (<c>IClinicContext</c>).</summary>
public interface IOpenClinic
{
    /// <summary>No when it is suspended or deleted, or when no clinic is set. Read each time.</summary>
    Task<bool> IsOpenAsync(CancellationToken cancellationToken = default);
}
