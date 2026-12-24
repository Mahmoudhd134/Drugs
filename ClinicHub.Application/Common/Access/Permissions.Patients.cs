namespace ClinicHub.Application.Common.Access;

public static partial class Permissions
{
    [PermissionModule("patients"), PartOf(Feature.Base)]
    public static class Patients
    {
        /// <summary>The patients list and their basic details.</summary>
        public const string List = "patients.list";
        /// <summary>Add a patient and edit the details.</summary>
        [Requires(List)] public const string Edit = "patients.edit";
        /// <summary>Merge two files of one patient.</summary>
        [Requires(List)] public const string Merge = "patients.merge";
        /// <summary>Import patients from a file.</summary>
        [Requires(List)] public const string Import = "patients.import";
        /// <summary>Record the patient's consent and what the patient asks for.</summary>
        [Requires(List)] public const string Consent = "patients.consent";
    }

    [PermissionModule("patients"), PartOf(Feature.Base)]
    public static class Files
    {
        /// <summary>Upload a file or a result.</summary>
        public const string Upload = "files.upload";
        /// <summary>See the patient's files and results.</summary>
        public const string Read = "files.read";
    }
}
