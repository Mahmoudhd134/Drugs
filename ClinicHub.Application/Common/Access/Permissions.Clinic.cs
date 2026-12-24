namespace ClinicHub.Application.Common.Access;

public static partial class Permissions
{
    [PermissionModule("clinic"), PartOf(Feature.Base)]
    public static class Clinic
    {
        /// <summary>Change an existing service's price, length and follow-up period, and stop it.</summary>
        [MedicalContent(false)] public const string ServicePrices = "clinic.servicePrices";
        /// <summary>Choose how the clinic works and edit its details.</summary>
        [MedicalContent(false)] public const string Details = "clinic.details";
        /// <summary>Stop a staff member's access, replace them or change their number.</summary>
        [MedicalContent(false)] public const string StaffAccess = "clinic.staffAccess";
        /// <summary>See the access history.</summary>
        [MedicalContent(false)] public const string AccessHistory = "clinic.accessHistory";
        /// <summary>Download the clinic's data.</summary>
        [MedicalContent(false), Reveals(Revealed.DataDownload)] public const string DownloadData = "clinic.downloadData";
        /// <summary>See the day's numbers.</summary>
        [MedicalContent(false)] public const string DayNumbers = "clinic.dayNumbers";
        /// <summary>Send a request to the platform team.</summary>
        [MedicalContent(false)] public const string SendRequests = "clinic.sendRequests";
    }
}
