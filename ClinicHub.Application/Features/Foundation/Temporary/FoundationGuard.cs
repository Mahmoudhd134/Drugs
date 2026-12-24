using ClinicHub.Application.Features.Access.Contract;
using ClinicHub.Application.Features.Foundation.Contract;
using ClinicHub.Domain.Common;

namespace ClinicHub.Application.Features.Foundation.Temporary;

/// <summary>What only a mistake of the code can bring: it throws where it is written, instead of reaching nobody in silence.</summary>
internal static class FoundationGuard
{
    /// <summary>A subject as its column keeps it. No colon in the module, so two subjects never become one text.</summary>
    public static string TextOf(Subject subject)
    {
        ArgumentNullException.ThrowIfNull(subject);
        if (string.IsNullOrWhiteSpace(subject.Module) || subject.Module.Length > FieldLimits.CodeMaxLength || subject.Module.Contains(':'))
            throw new ArgumentException($"A subject's module must be 1-{FieldLimits.CodeMaxLength} characters without a colon.", nameof(subject));
        const int longestId = FieldLimits.KeyMaxLength - FieldLimits.CodeMaxLength - 1;
        if (string.IsNullOrWhiteSpace(subject.Id) || subject.Id.Length > longestId)
            throw new ArgumentException($"A subject's id must be 1-{longestId} characters.", nameof(subject));
        return $"{subject.Module}:{subject.Id}";
    }

    /// <summary>Somebody is named, and every permission is a registered one.</summary>
    public static void CheckPeople(string permission, IReadOnlyList<int> staffIds, string insteadPermission = null)
    {
        if (permission is null && staffIds is null or { Count: 0 })
            throw new ArgumentException("Nobody is named: a permission or staff members.");
        // A trial clinic has every registered permission
        foreach (var key in new[] { permission, insteadPermission })
            if (key is not null && !PermissionSet.AllInTrial.Has(key))
                throw new ArgumentException($"No permission '{key}' is registered.");
    }
}
