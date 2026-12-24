namespace ClinicHub.Application.Common.Access;

public static partial class Permissions
{
    [PermissionModule("visits"), PartOf(Feature.Base)]
    public static class Visits
    {
        /// <summary>Prepare the patient before the doctor.</summary>
        [MedicalContent(false)] public const string Prepare = "visits.prepare";
        /// <summary>Read the visit and the diagnosis: one's own visits, unless <see cref="AllDoctors"/>.</summary>
        [MedicalContent(true)] public const string Read = "visits.read";
        [MedicalContent(false), Requires(Read)] public const string Write = "visits.write";
        /// <summary>Lifts "one's own visits only" from the other visit permissions; gives nothing alone.</summary>
        [MedicalContent(false)] public const string AllDoctors = "visits.allDoctors";
        /// <summary>Correct a finished visit and move it to another file.</summary>
        [MedicalContent(false), Requires(Read)] public const string Correct = "visits.correct";
        /// <summary>Add diagnoses to the clinic's own list.</summary>
        [MedicalContent(false)] public const string AddDiagnoses = "visits.addDiagnoses";
        /// <summary>A doctor's approval of what a form says.</summary>
        [MedicalContent(false)] public const string ApproveForms = "visits.approveForms";
        /// <summary>Choose a visit type's form among the published ones.</summary>
        [MedicalContent(false)] public const string ChooseForm = "visits.chooseForm";
    }
}
