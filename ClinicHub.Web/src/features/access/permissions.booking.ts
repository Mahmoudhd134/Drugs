/** The booking module's permissions: mirrors Permissions.Booking.cs. */
export const BOOKING_PERMISSIONS = {
    bookings: {
        dayList: "bookings.dayList",
        edit: "bookings.edit",
        queue: "bookings.queue",
        order: "bookings.order",
        doctorDelay: "bookings.doctorDelay",
        enterMissed: "bookings.enterMissed",
        pastFollowUp: "bookings.pastFollowUp",
        doctorsHours: "bookings.doctorsHours",
    },
} as const;
