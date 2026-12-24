using ClinicHub.Application.Common.Access;
using ClinicHub.Application.Features.Access.Contract;
using ClinicHub.Application.Features.Foundation.Contract;

namespace ClinicHub.Application.Features.Access.SoldFeatures;

/// <summary>The clinic adds its staff and makes its jobs by itself. Its sentences: <c>access.soldFeatures.staffAndPermissions</c>.</summary>
internal static class StaffAndPermissionsFeature
{
    private const string Texts = "access.soldFeatures.staffAndPermissions.";

    private static readonly IReadOnlyList<string> Keys = [Permissions.Staff.Add, Permissions.Staff.ChangeJob, Permissions.Staff.EditJobs];

    public static readonly FeatureDeclaration Declaration = new(
        Feature.StaffAndPermissions,
        Is: new Sentence(Texts + "is"),
        Without: new Sentence(Texts + "without"),
        Needs: [],
        SuggestedFor: new Dictionary<ReadyJob, IReadOnlyList<string>> { [ReadyJob.Owner] = Keys, [ReadyJob.Manager] = Keys },
        Stops: new Sentence(Texts + "stops"),
        Stays: new Sentence(Texts + "stays"),
        Closing: new Sentence(Texts + "closing"));
}
