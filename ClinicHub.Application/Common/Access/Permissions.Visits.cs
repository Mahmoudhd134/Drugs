namespace ClinicHub.Application.Common.Access;

public static partial class Permissions
{
    [PermissionModule("visits"), PartOf(Feature.Base)]
    public static class Visits
    {
        /// <summary>Prepare the patient before the doctor.</summary>
        public const string Prepare = "visits.prepare";
        /// <summary>Read the visit and the diagnosis: one's own visits, unless <see cref="AllDoctors"/>.</summary>
        public const string Read = "visits.read";
        [Requires(Read)] public const string Write = "visits.write";
        /// <summary>Lifts "one's own visits only" from the other visit permissions; gives nothing alone.</summary>
        public const string AllDoctors = "visits.allDoctors";
        /// <summary>Correct a finished visit and move it to another file.</summary>
        [Requires(Read)] public const string Correct = "visits.correct";
        /// <summary>Add diagnoses to the clinic's own list.</summary>
        public const string AddDiagnoses = "visits.addDiagnoses";
        /// <summary>A doctor's approval of what a form says.</summary>
        public const string ApproveForms = "visits.approveForms";
        /// <summary>Choose a visit type's form among the published ones.</summary>
        public const string ChooseForm = "visits.chooseForm";
    }
}
