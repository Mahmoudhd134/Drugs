namespace ClinicHub.Application.Features.Operations.SelfCheck;

/// <summary>One part the self-check tries: writes something of its own and reads the same back, or throws.</summary>
public interface ICheckedPart
{
    CheckedPart Part { get; }
    Task TryAsync(CancellationToken cancellationToken);
}
