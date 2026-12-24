namespace ClinicHub.Application.Common.Access;

public static partial class Permissions
{
    [PermissionModule("booking"), PartOf(Feature.Base)]
    public static class Bookings
    {
        /// <summary>See today's list.</summary>
        public const string DayList = "bookings.dayList";
        /// <summary>Book, move and cancel.</summary>
        [Requires(DayList)] public const string Edit = "bookings.edit";
        /// <summary>Record an arrival and move the queue.</summary>
        [Requires(DayList)] public const string Queue = "bookings.queue";
        /// <summary>Change the order and let an urgent one in.</summary>
        [Requires(DayList)] public const string Order = "bookings.order";
        /// <summary>Record that the doctor is late or can't come.</summary>
        [Requires(DayList)] public const string DoctorDelay = "bookings.doctorDelay";
        /// <summary>Enter what was missed after an outage.</summary>
        [Requires(DayList)] public const string EnterMissed = "bookings.enterMissed";
        /// <summary>Go past the follow-up period, with a reason.</summary>
        [Requires(DayList)] public const string PastFollowUp = "bookings.pastFollowUp";
        /// <summary>Set the doctors' hours and days off.</summary>
        public const string DoctorsHours = "bookings.doctorsHours";
    }
}
