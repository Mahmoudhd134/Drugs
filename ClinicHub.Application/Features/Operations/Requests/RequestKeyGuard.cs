using ClinicHub.Application.Features.Operations.Contract;
using ClinicHub.Domain.Common;

namespace ClinicHub.Application.Features.Operations.Requests;

internal static class RequestKeyGuard
{
    /// <summary>A missing, blank or too long module or key is a programmer error.</summary>
    public static void Check(RequestKey key)
    {
        ArgumentNullException.ThrowIfNull(key);
        if (string.IsNullOrWhiteSpace(key.Module) || key.Module.Length > FieldLimits.CodeMaxLength)
            throw new ArgumentException($"A request's module must be 1-{FieldLimits.CodeMaxLength} characters.", nameof(key));
        if (string.IsNullOrWhiteSpace(key.Key) || key.Key.Length > FieldLimits.KeyMaxLength)
            throw new ArgumentException($"A request's key must be 1-{FieldLimits.KeyMaxLength} characters.", nameof(key));
    }
}
