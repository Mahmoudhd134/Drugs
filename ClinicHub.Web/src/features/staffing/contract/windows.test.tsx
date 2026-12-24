import {useState} from "react";
import {describe, expect, test, vi} from "vitest";
import {screen, waitFor, within} from "@testing-library/react";
import type {UserEvent} from "@testing-library/user-event";
import {aClinicContext, aMe, renderWithProviders} from "../../../test";
import {leaveWithMouse, nextPress, plain, pressBeside} from "../../../test/testUi.tsx";
import {UiRoot} from "../../../ui/root/UiRoot.tsx";
import {ConfirmWithPin} from "./ConfirmWithPin.tsx";
import {type RequestAnswer, type RequestKind, RequestWindow} from "./RequestWindow.tsx";

// The two windows a module opens: an act confirmed by its person, and what a request asks (docs/features/access/tech.md).

const TEXTS = {
    ar: {discount: "خصم 50 ج لعلي حسن", confirm: "أكّد", notNow: "ليس الآن", close: "إغلاق", request: "إضافة ليلى", done: "تم", notDone: "لم يتم"},
    en: {discount: "A discount of 50 for Ali Hassan", confirm: "Confirm", notNow: "Not now", close: "Close", request: "Add Laila", done: "Done", notDone: "Not done"},
};
type Lang = keyof typeof TEXTS;
type User = Parameters<typeof renderWithProviders>[1];

const inWindow = (name: string) => within(screen.getByRole("dialog")).getByRole("button", {name});
const expectClosed = () => waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());

describe.each(["ar", "en"] as const)("confirming an act (%s) @area:access", lang => {
    const t = TEXTS[lang];

    /** A discount that is given only when its person confirms it. `stays`: the page leaves the window open. */
    const openDiscount = async (stays = false) => {
        const onConfirm = vi.fn<(proof: string) => void>();
        const onCancel = vi.fn();
        const Discount = () => {
            const [open, setOpen] = useState(false);
            const [given, setGiven] = useState(0);
            return (
                <UiRoot>
                    <p data-testid="given">{given}</p>
                    <button type="button" onClick={() => setOpen(true)}>discount</button>
                    <ConfirmWithPin
                        open={open} sentence={t.discount}
                        onConfirm={proof => {
                            onConfirm(proof);
                            setGiven(before => before + 1);
                            if (!stays) setOpen(false);
                        }}
                        onCancel={() => {
                            onCancel();
                            setOpen(false);
                        }}
                    />
                </UiRoot>
            );
        };
        const {user} = await renderWithProviders(<Discount/>, {lang});
        const open = async () => {
            // The mouse goes from the window's button to the page's: without a layout they lie on one place
            leaveWithMouse();
            await user.click(screen.getByRole("button", {name: "discount"}));
            return screen.findByRole("dialog");
        };
        return {user, open, dialog: await open(), onConfirm, onCancel, given: () => screen.getByTestId("given").textContent};
    };

    test("the window has the act's sentence; confirmed, it gives the proof and the act is done, and the next time «not now» does nothing @STF-007", async () => {
        const {user, open, dialog, onConfirm, onCancel, given} = await openDiscount();
        expect(plain(dialog.textContent)).toContain(t.discount);
        expect(onConfirm).not.toHaveBeenCalled();
        await user.click(inWindow(t.confirm));
        await expectClosed();
        expect(onConfirm.mock.calls).toEqual([["temporary"]]);
        expect(onCancel).not.toHaveBeenCalled();
        expect(given()).toBe("1");

        nextPress();
        await open();
        await user.click(inWindow(t.notNow));
        await expectClosed();
        expect(onCancel).toHaveBeenCalledTimes(1);
        expect(given()).toBe("1");
    });

    test("pressed again and again it is confirmed once @STF-007", async () => {
        const {user, onConfirm, onCancel} = await openDiscount(true);
        await user.dblClick(inWindow(t.confirm));
        nextPress();
        const again = within(screen.getByRole("dialog")).queryByRole("button", {name: t.confirm});
        if (again) await user.click(again);
        expect(onConfirm).toHaveBeenCalledTimes(1);
        expect(onCancel).not.toHaveBeenCalled();
    });

    test("confirmed once, it can be confirmed again when it is opened again @STF-007", async () => {
        const {user, open, onConfirm} = await openDiscount();
        await user.click(inWindow(t.confirm));
        await expectClosed();
        nextPress();
        await open();
        await user.click(inWindow(t.confirm));
        await waitFor(() => expect(onConfirm).toHaveBeenCalledTimes(2));
    });

    test.each<[string, (user: UserEvent) => Promise<void>]>([
        ["«not now»", user => user.click(inWindow(t.notNow))],
        ["Esc", user => user.keyboard("{Escape}")],
        ["the close button", user => user.click(inWindow(t.close))],
    ])("left with %s it is cancelled and nothing happens @STF-007", async (_way, leave) => {
        const {user, onConfirm, onCancel, given} = await openDiscount();
        await leave(user);
        await expectClosed();
        expect(onCancel).toHaveBeenCalledTimes(1);
        expect(onConfirm).not.toHaveBeenCalled();
        expect(given()).toBe("0");
    });
});

const STAFF: User = {user: {me: aMe({context: aClinicContext({isTrial: true}), staff: {id: 42, fullName: "Mona Said"}})}};
const PLATFORM: User = {user: {context: "platform"}};

/** The window of a request, open. `stays`: the page leaves it open after an answer. */
const openRequest = async (lang: Lang, kind: RequestKind, who: User = STAFF, stays = false) => {
    const onAnswer = vi.fn<(answer: RequestAnswer) => void>();
    // Every way out is an answer: a window that also tells of its closing would be heard here
    const onClose = vi.fn();
    const Request = () => {
        const [open, setOpen] = useState(true);
        const props = {
            open, request: {kind, name: TEXTS[lang].request},
            onAnswer: (answer: RequestAnswer) => {
                onAnswer(answer);
                if (!stays) setOpen(false);
            },
            onClose,
        } as Parameters<typeof RequestWindow>[0];
        return <UiRoot><RequestWindow {...props}/></UiRoot>;
    };
    const {user} = await renderWithProviders(<Request/>, {lang, ...who});
    return {user, dialog: await screen.findByRole("dialog"), onAnswer, onClose};
};

describe.each(["ar", "en"] as const)("the window of a request (%s) @area:access", lang => {
    const t = TEXTS[lang];

    describe.each(["addStaff", "replaceStaff", "startStaff", "changeNumber", "changeJob", "openFeature"] as const)("%s", kind => {
        test.each([[true, "done"], [false, "notDone"]] as const)("it has the request's name, and the module gets done = %s with who and when @STF-012", async (done, button) => {
            const {user, dialog, onAnswer, onClose} = await openRequest(lang, kind);
            expect(plain(dialog.textContent)).toContain(t.request);
            expect(inWindow(t.done)).toBeInTheDocument();
            expect(inWindow(t.notDone)).toBeInTheDocument();

            const before = Date.now();
            await user.dblClick(inWindow(t[button]));
            await expectClosed();
            expect(onAnswer).toHaveBeenCalledTimes(1);
            const [answer] = onAnswer.mock.calls[0];
            expect(answer).toEqual({done, by: 42, at: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T[\d:.]+Z$/)});
            expect(Date.parse(answer.at)).toBeGreaterThanOrEqual(before);
            expect(Date.parse(answer.at)).toBeLessThanOrEqual(Date.now());
            expect(onClose).not.toHaveBeenCalled();
        });
    });

    test("it has two answers, and beside them only the button that closes a window @STF-012", async () => {
        const {dialog} = await openRequest(lang, "addStaff");
        const names = within(dialog).getAllByRole("button").map(button => plain(button.getAttribute("aria-label") ?? button.textContent));
        expect(names.sort()).toEqual([t.close, t.done, t.notDone].sort());
    });

    test.each<[string, (user: UserEvent) => Promise<void>]>([
        ["Esc", user => user.keyboard("{Escape}")],
        ["the close button", user => user.click(inWindow(t.close))],
        ["a press beside it", user => pressBeside(user, screen.getByRole("dialog"))],
    ])("closed with %s the module gets one answer: not done, with who and when @STF-012", async (_way, leave) => {
        const {user, onAnswer} = await openRequest(lang, "addStaff");
        await leave(user);
        // A press answers at once: no need to wait long
        await waitFor(() => expect(onAnswer.mock.calls).toEqual([[{done: false, by: 42, at: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T[\d:.]+Z$/)}]]), {timeout: 3000});
        await expectClosed();
        expect(onAnswer).toHaveBeenCalledTimes(1);
    });

    test("the first answer is the only one, whatever is pressed after it while the window is still there @STF-012", async () => {
        const {user, onAnswer} = await openRequest(lang, "addStaff", STAFF, true);
        await user.click(inWindow(t.notDone));
        nextPress();
        await user.click(inWindow(t.done));
        await user.keyboard("{Escape}");
        expect(onAnswer.mock.calls.map(([{done}]) => done)).toEqual([false]);
    });

    test("the platform team's answer has no staff member @STF-012", async () => {
        const {user, onAnswer} = await openRequest(lang, "openFeature", PLATFORM);
        await user.click(inWindow(t.done));
        expect(onAnswer).toHaveBeenCalledWith(expect.objectContaining({done: true, by: null}));
    });
});
