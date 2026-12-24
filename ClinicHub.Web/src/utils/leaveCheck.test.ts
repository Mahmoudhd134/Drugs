import {afterEach, describe, expect, test, vi} from "vitest";
import {confirmLeave, leaveBy, registerLeaveCheck} from "./leaveCheck.ts";

// Leaving a page with unsaved work by an exit that is no navigation: docs/features/foundation/tech.md "The page".

const open: (() => void)[] = [];
/** A page that opened, whose person answers `leaves` when asked. */
const aPage = (leaves: boolean) => {
    const [check, stays] = [vi.fn(async () => leaves), vi.fn()];
    const close = registerLeaveCheck(check, stays);
    open.push(close);
    return {check, stays, close};
};
afterEach(() => open.splice(0).forEach(close => close()));

describe("leaving by an exit that is no navigation @area:access", () => {
    test("no page asks: the exit is done @CLIN-024", async () => {
        const exit = vi.fn(async () => undefined);
        await leaveBy(exit);
        expect(exit).toHaveBeenCalledTimes(1);
    });

    test("they stay: the exit isn't done, and the page asks again the next time @CLIN-024", async () => {
        const page = aPage(false);
        const exit = vi.fn(async () => undefined);
        await leaveBy(exit);
        await leaveBy(exit);
        expect(exit).not.toHaveBeenCalled();
        expect(page.check).toHaveBeenCalledTimes(2);
    });

    test("they leave and the exit fails: the page is told that it stays, and the failure goes on to who asked @CLIN-024", async () => {
        const page = aPage(true);
        const exit = vi.fn(async () => {
            expect(page.stays, "not before it failed").not.toHaveBeenCalled();
            throw new Error("no answer");
        });
        await expect(leaveBy(exit)).rejects.toThrow("no answer");
        expect(exit).toHaveBeenCalledTimes(1);
        expect(page.stays).toHaveBeenCalledTimes(1);
    });

    test("a page that doesn't ask to be told: the failure goes on all the same @CLIN-024", async () => {
        open.push(registerLeaveCheck(async () => true));
        await expect(leaveBy(() => Promise.reject(new Error("no answer")))).rejects.toThrow("no answer");
    });

    test("a page that closes takes its own question away, and not that of the page that opened before it closed @CLIN-024", async () => {
        const [first, second] = [aPage(false), aPage(false)];
        first.close();
        expect(await confirmLeave()).toBe(false);
        expect(second.check).toHaveBeenCalledTimes(1);
        expect(first.check).not.toHaveBeenCalled();
        second.close();
        expect(await confirmLeave()).toBe(true);
    });
});
