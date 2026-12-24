/*
 * The check of a page with unsaved work, for the exits that don't start as a navigation: logging out changes the session first, and that
 * is a move nothing blocks. In a small file of its own: the frame imports it, and it must not pull in a page.
 */

type LeaveCheck = () => Promise<boolean>;

let check: LeaveCheck | null = null;

/** The open page's check; returns the unregister function. One at a time: one page is on the screen. */
export const registerLeaveCheck = (leaveCheck: LeaveCheck) => {
    check = leaveCheck;
    return () => {
        if (check === leaveCheck) check = null;
    };
};

/** True when leaving is fine: no page with a check, nothing unsaved, or the person chose to leave. */
export const confirmLeave = () => (check ? check() : Promise.resolve(true));
