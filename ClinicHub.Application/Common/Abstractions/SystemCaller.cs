namespace ClinicHub.Application.Common.Abstractions;

/// <inheritdoc />
internal sealed class SystemCaller(ICurrentUser currentUser) : ISystemCaller
{
    public bool IsSystem { get; private set; }

    public void Enter()
    {
        if (currentUser.IsAuthenticated)
            throw new InvalidOperationException("Someone is signed in here: the system acts only in a scope of its own.");
        IsSystem = true;
    }
}
