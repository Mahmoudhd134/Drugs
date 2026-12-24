namespace ClinicHub.Application.Features.Access.Contract;

/// <summary>The ready jobs. A clinic's job says which of them it is like, whatever its name; many are like none.</summary>
public enum ReadyJob
{
    Owner,
    Manager,
    Doctor,
    Secretary,
    Assistant,
}
