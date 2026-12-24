/** What the other modules use of the staff: confirming with a PIN, the window of a request, and the staff's line on the setup page. */
const staffing = {
    staffing: {
        confirm: {
            title: "Confirm?",
            act: "Confirm",
        },
        request: {
            done: "Done",
            notDone: "Not done",
        },
        line: {
            staff_zero: "No staff",
            staff_one: "1 staff member",
            staff_two: "2 staff members",
            staff_few: "{{count, count}} staff members",
            staff_many: "{{count, count}} staff members",
            staff_other: "{{count, count}} staff members",
            nobodySeesPatients: "Nobody sees patients",
            neverEntered: "Not signed in yet: \u2068{{names}}\u2069",
        },
    },
};

export default staffing;
