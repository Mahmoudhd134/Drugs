namespace ClinicHub.Application.Features.Operations.Contract;

/// <summary>What carries messages to phones. None is registered yet.</summary>
public interface ICarrier
{
    Task<SendAnswer> CarryAsync(string phone, string text, CancellationToken cancellationToken);
}
