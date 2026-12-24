/*
 * The check of a page with unsaved work, for the exits that don't start as a navigation: logging out changes the session first, and that
 * is a move nothing blocks. In a small file of its own: the frame imports it, and it must not pull in a page.
 */

type LeaveCheck = () => Promise<boolean>;

let check: LeaveCheck | null = null;
let stays: (() => void) | null = null;

/**
 * The open page's check; returns the unregister function. One at a time: one page is on the screen. `onStay`: they chose to leave, but the
 * exit failed and the page is still there.
 */
export const registerLeaveCheck = (leaveCheck: LeaveCheck, onStay?: () => void) => {
    [check, stays] = [leaveCheck, onStay ?? null];
    return () => {
        if (check === leaveCheck) [check, stays] = [null, null];
    };
};

/** True when leaving is fine: no page with a check, nothing unsaved, or the person chose to leave. */
export const confirmLeave = () => (check ? check() : Promise.resolve(true));

/** Does `exit` when leaving is fine. It may fail: a page that is still there is told so. */
export const leaveBy = async (exit: () => Promise<void>) => {
    if (!await confirmLeave()) return;
    try {
        await exit();
    } finally {
        stays?.();
    }
};
