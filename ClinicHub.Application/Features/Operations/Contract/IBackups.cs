namespace ClinicHub.Application.Features.Operations.Contract;

public interface IBackups
{
    /// <summary>When the last backup that succeeded was made (UTC); null = none yet, which is the answer for now.</summary>
    Task<DateTime?> LastAsync(CancellationToken cancellationToken = default);
}
