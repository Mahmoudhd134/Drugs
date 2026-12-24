namespace ClinicHub.Application.Common.Access;

public static partial class Permissions
{
    [PermissionModule("booking"), PartOf(Feature.Base)]
    public static class Bookings
    {
        /// <summary>See today's list.</summary>
        [MedicalContent(false)] public const string DayList = "bookings.dayList";
        /// <summary>Book, move and cancel.</summary>
        [MedicalContent(false), Requires(DayList)] public const string Edit = "bookings.edit";
        /// <summary>Record an arrival and move the queue.</summary>
        [MedicalContent(false), Requires(DayList)] public const string Queue = "bookings.queue";
        /// <summary>Change the order and let an urgent one in.</summary>
        [MedicalContent(false), Requires(DayList)] public const string Order = "bookings.order";
        /// <summary>Record that the doctor is late or can't come.</summary>
        [MedicalContent(false), Requires(DayList)] public const string DoctorDelay = "bookings.doctorDelay";
        /// <summary>Enter what was missed after an outage.</summary>
        [MedicalContent(false), Requires(DayList)] public const string EnterMissed = "bookings.enterMissed";
        /// <summary>Go past the follow-up period, with a reason.</summary>
        [MedicalContent(false), Requires(DayList)] public const string PastFollowUp = "bookings.pastFollowUp";
        /// <summary>Set the doctors' hours and days off.</summary>
        [MedicalContent(false)] public const string DoctorsHours = "bookings.doctorsHours";
    }
}
