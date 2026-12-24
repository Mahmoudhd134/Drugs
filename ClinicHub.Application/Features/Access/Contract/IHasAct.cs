namespace ClinicHub.Application.Features.Access.Contract;

/// <summary>
/// A command or query that says what it does. Every new one does; those of before are a written list that only shrinks
/// (docs/features/foundation/tech.md).
/// </summary>
public interface IHasAct
{
    static abstract Act Act { get; }
}
