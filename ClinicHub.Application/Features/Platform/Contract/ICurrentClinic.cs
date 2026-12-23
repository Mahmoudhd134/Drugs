namespace ClinicHub.Application.Features.Platform.Contract;

/// <summary>What the other modules may know of the current clinic (<c>IClinicContext</c>).</summary>
public interface ICurrentClinic
{
    /// <summary>Null when the request has no clinic.</summary>
    Task<CurrentClinic> GetAsync(CancellationToken cancellationToken = default);
}

public sealed record CurrentClinic(int Id, string Name, bool IsTrial);
