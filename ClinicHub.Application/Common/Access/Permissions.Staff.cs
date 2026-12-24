namespace ClinicHub.Application.Common.Access;

public static partial class Permissions
{
    [PermissionModule("staff"), PartOf(Feature.StaffAndPermissions)]
    public static class Staff
    {
        [MedicalContent(false), Reveals(Revealed.Staff)] public const string Add = "staff.add";
        /// <summary>Change which jobs a staff member has.</summary>
        [MedicalContent(false), Reveals(Revealed.Staff)] public const string ChangeJob = "staff.changeJob";
        /// <summary>Make a job and edit its permissions.</summary>
        [MedicalContent(false), Reveals(Revealed.Staff)] public const string EditJobs = "staff.editJobs";
    }
}
