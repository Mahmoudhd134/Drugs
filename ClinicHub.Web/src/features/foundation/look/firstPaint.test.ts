import {afterEach, beforeEach, describe, expect, test, vi} from "vitest";
import agreed from "../../../ui/theme/derive.expected.json";
import {FIRST_PAINT_ID, followContext} from "./firstPaint.ts";
import {keepLook} from "./kept.ts";
import {lookKey} from "./storage.ts";

// What is drawn before the application: docs/features/foundation/tech.md "The look", «The first paint». The colours are the
// agreed ones of the theme (derive.expected.json). In a browser: e2e/foundation/clinic-look.spec.ts.

/** The bar and the ground of a colour, by day and at night. */
const coloursOf = (colour: string) => {
    const {light, dark} = agreed.full.find(({choices}) => choices.colour === colour)!.theme;
    return [light, dark].map(({bar, ground}) => ({bar, ground}));
};
const NASIM = coloursOf("#07495d");
const NABD = coloursOf("#8d1c4c");
const GREYS = coloursOf("#808080");

/** The clinic this device was last in (docs/tech/overview.md "Browser storage"). */
const LAST = "clinichub.clinicLook.last";
const wasIn = (clinicId: number) => localStorage.setItem(LAST, String(clinicId));

const drawing = () => document.getElementById(FIRST_PAINT_ID);
const drawn = () => {
    const css = drawing()?.querySelector("style")?.textContent;
    if (!css) return null;
    const valuesOf = (name: string) => [...css.matchAll(new RegExp(`--${name}: ([^;]+);`, "g"))].map(([, value]) => value);
    const [bars, grounds] = [valuesOf("bar"), valuesOf("ground")];
    return [0, 1].map(time => ({bar: bars[time], ground: grounds[time]}));
};

/** The page is loaded at `address`: the script in index.html runs. */
const load = async (address: string) => {
    window.history.replaceState(null, "", address);
    vi.resetModules();
    await import("./firstPaint.entry.ts");
};

describe("the first paint @area:ux", () => {
    beforeEach(() => {
        localStorage.clear();
        vi.useFakeTimers({toFake: ["setTimeout", "clearTimeout"]});
    });
    afterEach(() => {
        drawing()?.remove();
        window.history.replaceState(null, "", "/");
    });

    test.each(["/", "/setup", "/protocols/7"])("at %s a device that kept the clinic's look draws it, and no other colour later @LOOK-056", async address => {
        wasIn(7);
        keepLook(lookKey(7), {theme: "nabd", colour: null});
        keepLook(lookKey(8), {theme: "nasim", colour: null});
        await load(address);
        expect(drawn()).toEqual(NABD);
        await vi.advanceTimersByTimeAsync(10_000);
        expect(drawn()).toEqual(NABD);
    });

    test("it holds no name, letter or logo, and nobody is told of it @LOOK-056", async () => {
        wasIn(7);
        keepLook(lookKey(7), {theme: "nabd", colour: null});
        await load("/setup");
        const {textContent} = drawing()!;
        expect(textContent).toBe(drawing()!.querySelector("style")!.textContent);
        expect(drawing()!.querySelector("img, svg")).toBeNull();
        expect(drawing()).toHaveAttribute("aria-hidden", "true");
    });

    test("a new device at an address that only a trial clinic has: greys, still at 1.9 seconds, and ours after 2 @LOOK-057 @LOOK-089", async () => {
        await load("/setup");
        expect(drawn()).toEqual(GREYS);
        await vi.advanceTimersByTimeAsync(1_900);
        expect(drawn()).toEqual(GREYS);
        await vi.advanceTimersByTimeAsync(100);
        expect(drawn()).toEqual(NASIM);
    });

    test("the clinic is known before the 2 seconds: the greys stay until its frame, ours never comes @LOOK-058", async () => {
        await load("/setup");
        await vi.advanceTimersByTimeAsync(1_000);
        followContext({type: "clinic", clinicId: 7, isTrial: true});
        await vi.advanceTimersByTimeAsync(10_000);
        expect(drawn()).toEqual(GREYS);
    });

    test.each([
        ["broken", "{"],
        ["of another version", JSON.stringify({v: 99, theme: "nabd", color: null})],
        ["gone", null],
    ])("the kept look is %s: greys first at any address of the clinic, and ours after 2 seconds @LOOK-090", async (_what, kept) => {
        for (const address of ["/", "/drugs", "/setup"]) {
            wasIn(7);
            if (kept) localStorage.setItem(lookKey(7), kept);
            await load(address);
            expect(drawn(), address).toEqual(GREYS);
            await vi.advanceTimersByTimeAsync(1_900);
            expect(drawn(), address).toEqual(GREYS);
            await vi.advanceTimersByTimeAsync(100);
            expect(drawn(), address).toEqual(NASIM);
            drawing()!.remove();
        }
    });

    test.each(["/", "/drugs", "/protocols/7", "/settings", "/setups"])("a new device at %s: nothing, and nothing later @LOOK-091", async address => {
        await load(address);
        expect(drawing()).toBeNull();
        await vi.advanceTimersByTimeAsync(10_000);
        expect(drawing()).toBeNull();
    });

    test.each(["/login", "/select-clinic", "/admin", "/admin/clinics/7", "/platform"])(
        "%s never has a clinic's look, whatever was open here before @LOOK-063 @LOOK-091", async address => {
            wasIn(7);
            keepLook(lookKey(7), {theme: "nabd", colour: null});
            await load(address);
            await vi.advanceTimersByTimeAsync(10_000);
            expect(drawing()).toBeNull();
        });

    test("a browser that keeps nothing: the page opens as on a new device, with no error @LOOK-062", async () => {
        vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
            throw new DOMException("refused", "SecurityError");
        });
        await load("/drugs");
        expect(drawing()).toBeNull();
        await load("/setup");
        expect(drawn()).toEqual(GREYS);
    });

    test.each([
        ["nobody is signed in", null],
        ["the session can't be read", undefined],
        ["it is the platform", {type: "platform"}],
        ["it is an ordinary clinic", {type: "clinic", clinicId: 7}],
        ["it is another trial clinic", {type: "clinic", clinicId: 8, isTrial: true}],
    ])("%s: what was drawn goes @LOOK-060 @LOOK-092", async (_what, context) => {
        wasIn(7);
        keepLook(lookKey(7), {theme: "nabd", colour: null});
        await load("/setup");
        expect(drawn()).toEqual(NABD);
        followContext(context);
        expect(drawing()).toBeNull();
    });

    test("the same clinic: it stays until the clinic's frame takes its place @LOOK-092", async () => {
        wasIn(7);
        keepLook(lookKey(7), {theme: "nabd", colour: null});
        await load("/setup");
        followContext({type: "clinic", clinicId: 7, isTrial: true});
        expect(drawn()).toEqual(NABD);
    });

    test("the device remembers the trial clinic it is in, and none in any other place; a session that can't be read changes nothing @LOOK-092", () => {
        followContext({type: "clinic", clinicId: 7, isTrial: true});
        expect(localStorage.getItem(LAST)).toBe("7");
        followContext(undefined);
        expect(localStorage.getItem(LAST)).toBe("7");
        for (const context of [null, {type: "platform"}, {type: "clinic", clinicId: 9}]) {
            wasIn(7);
            followContext(context);
            expect(localStorage.getItem(LAST)).toBeNull();
        }
    });
});
