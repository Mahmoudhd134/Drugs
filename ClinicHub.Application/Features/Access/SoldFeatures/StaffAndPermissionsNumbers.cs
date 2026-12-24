using ClinicHub.Application.Features.Access.Contract;

namespace ClinicHub.Application.Features.Access.SoldFeatures;

/// <summary>How many active staff members and jobs the clinic has: they stay as they are.</summary>
internal sealed class StaffAndPermissionsNumbers : IClosingNumbers
{
    public Task<IReadOnlyDictionary<string, object>> ReadAsync(CancellationToken cancellationToken = default) => throw new NotImplementedException();
}
