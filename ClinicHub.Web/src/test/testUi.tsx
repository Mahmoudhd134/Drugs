import type {ReactNode} from "react";
import {act, cleanup, fireEvent, render, screen} from "@testing-library/react";
import userEvent, {type UserEvent} from "@testing-library/user-event";
import {afterEach, expect, vi} from "vitest";
import i18n from "../i18n";
import type {LanguageCode} from "../i18n/languages.ts";
import {dayOf} from "../ui/field/days.ts";
import type {Day} from "../ui/field/types.ts";
import {type Look, UiRoot} from "../ui/root/UiRoot.tsx";
import type {Outcome} from "../ui/types.ts";

/** Helpers of the parts' tests. */

// jsdom has no layout, hence no ResizeObserver: nothing ever changes its size
class NoResize implements ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
}
globalThis.ResizeObserver ??= NoResize;
// Nor checkVisibility: what is hidden by an attribute, a style, or one of the two class names that hide (the sheet isn't here)
const isDrawn = (element: Element | null): boolean =>
    !element || (!element.matches(".hidden") && getComputedStyle(element).display !== "none" && isDrawn(element.parentElement));
const isSeen = (element: Element) => getComputedStyle(element).visibility === "visible" && !element.closest(".invisible");
Element.prototype.checkVisibility ??= function (this: Element, {visibilityProperty = false} = {}) {
    return this.isConnected && isDrawn(this) && (!visibilityProperty || isSeen(this));
};

// Nor animations: nothing is still moving
Element.prototype.getAnimations ??= () => [];

/** A day that is known to be real. */
export const aDay = (text: string): Day => {
    const day = dayOf(text);
    if (!day) throw new Error(`${text} is no day`);
    return day;
};

/** Renders inside the parts' root, in Arabic unless said. `again` draws the same place with something else in it. */
export const show = async (ui: ReactNode, {lang = "ar", look}: { lang?: LanguageCode; look?: Look } = {}) => {
    await act(async () => {
        await i18n.changeLanguage(lang);
    });
    const {rerender, unmount, container} = render(<UiRoot look={look}>{ui}</UiRoot>);
    return {
        user: userEvent.setup({delay: null}),
        again: (next: ReactNode) => rerender(<UiRoot look={look}>{next}</UiRoot>),
        unmount,
        container,
    };
};

// How far the tests before went: after each the page's clock is 5 seconds on, past every time in which keys are ignored
let ahead = 0;
const realNow = performance.now.bind(performance);
performance.now = () => realNow() + ahead;

/**
 * Stops the page's whole clock; `pass(ms)` moves it. Testing Library waits between steps with a timer and moves only Jest's
 * clock by itself: it is shown this one under Jest's name (as in src/test/timers.ts). setup.ts puts the real clock back.
 */
export const stopClock = () => {
    vi.stubGlobal("jest", {advanceTimersByTime: (ms: number) => vi.advanceTimersByTime(ms)});
    vi.useFakeTimers({
        toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date", "performance", "requestAnimationFrame", "cancelAnimationFrame"],
    });
    // The stopped one would begin at 0 again: before the end of a second of deaf keys that an earlier test left behind
    const [stopped, begun] = [performance.now.bind(performance), realNow() + ahead];
    performance.now = () => begun + stopped();
    return {
        pass: (ms: number) => act(async () => {
            await vi.advanceTimersByTimeAsync(ms);
        }),
    };
};

// What still waits at a test's end ends with it: a place that ignores presses for 3 seconds is every place here, as jsdom has no
// layout, and a window or a panel may begin one as it goes. On the real clock the mouse leaves the place instead.
afterEach(async () => {
    const pass = async () => {
        if (vi.isFakeTimers()) await act(async () => void await vi.advanceTimersByTimeAsync(5_000));
    };
    await pass();
    cleanup();
    await pass();
    window.dispatchEvent(new PointerEvent("pointermove", {pointerType: "mouse", clientX: 5_000, clientY: 5_000}));
    // And the person has moved on by another key, or Enter would stay deaf for half a second after an act whose button is gone
    window.dispatchEvent(new KeyboardEvent("keydown", {key: "Shift"}));
    ahead += 5_000;
});

/** An answer that comes when the test says so; `fail` is an error nobody expected. */
export const anAnswer = <T extends Outcome = Outcome>() => {
    let come!: (outcome: T | undefined) => void;
    let fail!: (error: Error) => void;
    const promise = new Promise<T | undefined>((resolve, reject) => {
        come = resolve;
        fail = reject;
    });
    return {
        promise,
        /** Done, unless said. */
        come: (outcome?: T) => act(async () => come(outcome)),
        fail: () => act(async () => fail(new Error("no answer"))),
    };
};

const MARKS = /[\u200e\u200f\u061c\u2066-\u2069]/g;
/** A text as it is read: without the marks that only set its direction. */
export const plain = (text: string | null | undefined) => (text ?? "").replace(MARKS, "").replace(/\s+/g, " ").trim();
/** An accessible name or a text, whatever direction marks stand in it. */
export const said = (text: string) => (actual: string) => plain(actual) === text;

const LIVE = `[aria-live="polite"], [role="status"], [role="log"]`;
export const liveRegions = () => [...document.querySelectorAll<HTMLElement>(LIVE)].filter(region => !region.parentElement?.closest(LIVE));
/**
 * What a screen reader is told politely from now on, in order: a text put into a region that was already there. A region that
 * arrives together with its text isn't reliably read, so it doesn't count.
 */
export const listen = () => {
    const heard: string[] = [];
    const observer = new MutationObserver(records => {
        const regions = new Set(records.map(({target}) => (target instanceof Element ? target : target.parentElement)?.closest(LIVE)));
        for (const region of regions) {
            const text = plain(region?.textContent);
            if (text) heard.push(text);
        }
    });
    observer.observe(document.body, {subtree: true, childList: true, characterData: true});
    return heard;
};

/** What is told at once. An empty alert only waits for its text. */
export const alerts = () => screen.queryAllByRole("alert").map(alert => plain(alert.textContent)).filter(Boolean);

/**
 * The mouse goes away from where it pressed: a place that ignores presses until then is every place here, as jsdom has no layout.
 */
export const leaveWithMouse = () => act(() => void window.dispatchEvent(new PointerEvent("pointermove", {pointerType: "mouse", clientX: 5_000, clientY: 5_000})));

/**
 * Enter or Space kept down on what has the focus, or on what gets it meanwhile, then released. The browser repeats the key;
 * a repeat of Enter that nobody stops presses the focused thing, Space presses a button only when it is released.
 */
export const holdKey = async (user: UserEvent, key: "Enter" | "Space", settle: () => Promise<unknown> = async () => undefined) => {
    await user.keyboard(`[${key}>]`);
    await settle();
    for (let i = 0; i < 6; i++) {
        await act(async () => {
            const focused = document.activeElement as HTMLElement;
            const goesOn = fireEvent.keyDown(focused, {key: key === "Enter" ? "Enter" : " ", code: key, repeat: true});
            if (goesOn && key === "Enter") focused.click();
        });
        await settle();
    }
    await user.keyboard(`[/${key}]`);
    await settle();
};

/** The elements come one after another in the page (one may hold the next). */
export const expectInOrder = (...elements: Element[]) => {
    const places = elements.slice(1).map((element, i) => elements[i].compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING);
    expect(places.every(Boolean), "the order in the page").toBe(true);
};

/**
 * Text that is gone, or out of reach of eyes, keyboard and screen reader. jsdom has no sheet of the parts, so the two class
 * names that take a thing away for all three (visibility: hidden, display: none) are known here by name.
 */
export const isAway = (text: string) =>
    screen.queryAllByText(said(text)).every(element => element.closest("[hidden], [inert], .invisible, .hidden") !== null);

/** An icon in the element or right beside its text, not read by a screen reader. */
export const expectIcon = (element: HTMLElement) => {
    const icon = element.querySelector("svg") ?? element.parentElement?.querySelector("svg");
    expect(icon, "an icon").toBeTruthy();
    expect(icon!.closest(`[aria-hidden="true"]`), "an icon that isn't read").not.toBeNull();
};

/** The tooltip that shows this text: never the button that has it as its name. */
export const tooltip = (text: string) => screen.queryAllByText(said(text)).find(element => !element.closest("button"));

/** The option the keyboard is on, whether the list moves the focus or only points at it. */
export const markedOption = () => {
    const focused = document.activeElement;
    const pointed = document.getElementById(focused?.getAttribute("aria-activedescendant") ?? "");
    const option = pointed ?? focused;
    return option?.getAttribute("role") === "option" ? plain(option.textContent) : null;
};

/** Tab until the focus is inside `place`. */
export const tabInto = async (user: UserEvent, place: HTMLElement) => {
    for (let i = 0; i < 12 && !place.contains(document.activeElement); i++) await user.tab();
    expect(place).toContainElement(document.activeElement as HTMLElement);
};

/** A press beside a window, on what a pointer would meet there: the layer behind it, or what the window stands in. */
export const pressBeside = async (user: UserEvent, dialog: HTMLElement) => {
    const parent = dialog.parentElement!;
    const layer = [...parent.children].reverse().find(element =>
        element !== dialog && element instanceof HTMLElement && !element.textContent && !element.hasAttribute("tabindex"));
    await user.click(layer ?? parent);
};
