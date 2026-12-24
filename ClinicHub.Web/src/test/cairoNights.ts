/**
 * The nights the clinic's day and its times are tried on, each moment as the server sends it (UTC) with what a clock in Cairo shows.
 * The backend's copy: tests/ClinicHub.UnitTests/TestSupport/CairoNights.cs.
 */
export const CAIRO_NIGHTS = {
    /** Saturday 2 January 2027 */
    winter: {sixPm: "2027-01-02T16:00:00Z", midnight: "2027-01-02T22:00:00Z", twelveForty: "2027-01-02T22:40:00Z"},
    /** Thursday 29 April 2027: at 12:00 AM the clock shows 1:00. `before` 11:30 PM, `after` 1:20 AM */
    forward: {before: "2027-04-29T21:30:00Z", after: "2027-04-29T22:20:00Z"},
    /** Thursday 28 October 2027: at 12:00 AM the clock shows 11:00 PM again. `before` 11:40 PM, `after` 11:20 PM, `pastMidnight` 12:30 AM */
    back: {before: "2027-10-28T20:40:00Z", after: "2027-10-28T21:20:00Z", pastMidnight: "2027-10-28T22:30:00Z"},
} as const;
