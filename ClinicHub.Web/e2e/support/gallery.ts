import {expect, type Locator, type Page, test} from "@playwright/test";
import type {Lang} from "./texts.ts";
import {galleryPage} from "./galleryPage.ts";

/** The gallery of the parts (docs/design/ui-parts.md § The gallery): opening a part or a scene, its log, and what is measured in it. */

export const GALLERY_PARTS = ["button", "field", "mark", "count", "menu", "tooltip", "window", "panel", "strip", "result", "call", "placeholder", "list", "block", "frame", "page", "booking", "look"] as const;
export type GalleryPart = (typeof GALLERY_PARTS)[number];
export type GallerySettings = { lang?: Lang; look?: "nasim" | "nabd"; /** Six digits, without the sign. */ colour?: string; answer?: "ok" | "fail" | "unknown" | "error" | "never"; /** What «تأكد الآن» finds out: it was done, unless `not`. */ check?: "not"; wait?: number };

/** The parts' own words, written out from the contract and the catalog. */
export const UI_TEXTS = {
    ar: {
        back: "رجوع", close: "إغلاق", undo: "تراجع", notNow: "ليس الآن", more: "المزيد", today: "اليوم", tomorrow: "غدًا", anotherDay: "يوم آخر",
        calledNow: "مطلوب الآن", noReply: "لا رد", skip: "اذهب إلى المحتوى", menu: "القائمة الرئيسية", bell: /^التنبيهات/,
    },
    en: {
        back: "Back", close: "Close", undo: "Undo", notNow: "Not now", more: "More", today: "Today", tomorrow: "Tomorrow", anotherDay: "Another day",
        calledNow: "Patient called now", noReply: "No reply", skip: "Go to the content", menu: "Main menu", bell: /^Notifications/,
    },
} as const;

/** The specs set the width, the language, the look and the colours themselves, so one project runs them. */
export const onlyOnce = (project: "ar-desktop" | "ar-phone" = "ar-desktop") =>
    test.skip(({isMobile, locale}) => (isMobile ? "ar-phone" : locale === "ar-EG" ? "ar-desktop" : "") !== project, `they set their own width and language: only in ${project}`);

export const SIZES = {phone: {width: 390, height: 700}, small: {width: 320, height: 700}, tablet: {width: 768, height: 1024}, computer: {width: 1366, height: 650}};

const prepared = new WeakSet<Page>();
const openAddress = async (page: Page, part: string, example: string | null, settings: GallerySettings) => {
    if (!prepared.has(page)) await page.addInitScript(`window.gallery = (${galleryPage.toString()})()`);
    prepared.add(page);
    const query = new URLSearchParams({part, ...(example ? {example} : {}), ...Object.fromEntries(Object.entries(settings).map(([name, value]) => [name, String(value)]))});
    await page.goto(`/__harness/ui/index.html?${query}`);
    await page.locator("[data-clinic-ui]").first().waitFor();
    const what = example ? `${part}: ${example}` : part;
    const state = await page.evaluate(async () => {
        await document.fonts.ready;
        return {
            shown: document.querySelector("[data-testid=log]") !== null,
            notBuilt: [...new Set([...document.querySelectorAll<HTMLElement>("[data-not-built]")].map(e => e.dataset.notBuilt))],
        };
    });
    expect(state.shown, `the gallery has examples of ${what}`).toBe(true);
    expect(state.notBuilt, `${what}: parts without code`).toEqual([]);
};

export const openPart = (page: Page, part: GalleryPart, settings: GallerySettings = {}) => openAddress(page, part, null, settings);
export const openExample = (page: Page, part: GalleryPart, example: string, settings: GallerySettings = {}) => openAddress(page, part, example, settings);
/** One of the specs' own scenes (e2e/harness/ui/examples/scenes.tsx), alone. */
export const openScene = (page: Page, scene: string, settings: GallerySettings = {}) => openAddress(page, "scenes", scene, settings);

/** What was pressed, a line each. */
export const logOf = async (page: Page) => ((await page.getByTestId("log").textContent()) ?? "").split("\n").filter(Boolean);

/** Changes what a scene shows, without its controls: the pointer and the focus stay where they are. */
export const tell = (page: Page, change: Record<string, unknown>) =>
    page.evaluate(detail => { window.dispatchEvent(new CustomEvent("scene", {detail})); }, change);

/** Movements are over: transitions ended, and the call's breathing, which goes on for 6 s, brought to its end. */
export const settle = async (page: Page) => {
    await page.waitForFunction(() => {
        const moving = document.getAnimations().filter(a => a.playState === "running" && a.effect?.getComputedTiming().iterations !== Infinity);
        for (const animation of moving) if ((animation.effect?.getComputedTiming().iterations ?? 1) > 1) animation.finish();
        return moving.length === 0;
    });
};

/** The half second is over in which the place of a press takes no other one: a person's next press, not the second of a double one. */
export const nextPress = async (page: Page) => {
    const from = await page.evaluate(() => performance.now());
    await page.waitForFunction(start => performance.now() - start > 550, from);
};

export type Rect = { left: number; right: number; top: number; bottom: number; width: number; height: number };
export const rectOf = (locator: Locator): Promise<Rect> => locator.evaluate(e => {
    const {left, right, top, bottom, width, height} = e.getBoundingClientRect();
    return {left, right, top, bottom, width, height};
});
/** A rectangle measured from the side where reading starts. */
export const fromStart = (rect: Rect, lang: Lang, width: number) =>
    lang === "ar" ? {start: width - rect.right, end: width - rect.left} : {start: rect.left, end: rect.right};

/** Whole on the screen, with nothing over it. */
export const expectOnTop = async (locator: Locator, what: string) => {
    await expect(locator, what).toBeVisible();
    await expect.poll(() => locator.evaluate(e => window.gallery.covered(e)), {message: `${what} is whole on the screen, nothing over it`}).toBeNull();
};
/** Its box is inside the window. */
export const expectInside = async (page: Page, locator: Locator, what: string) => {
    const {width, height} = page.viewportSize()!;
    await expect.poll(async () => {
        const box = await rectOf(locator);
        return box.width > 1 && box.height > 1 && box.left >= -1 && box.top >= -1 && box.right <= width + 1 && box.bottom <= height + 1
            ? "inside" : `${[box.left, box.top, box.right, box.bottom].map(Math.round).join(", ")} of ${width}x${height}`;
    }, {message: `${what} is inside the screen`}).toBe("inside");
};
export const expectNear = (value: number, wanted: number, what: string, within = 1) =>
    expect(Math.abs(value - wanted), `${what}: ${value}, wanted ${wanted}`).toBeLessThanOrEqual(within);

export const colorOf = (page: Page, name: string) => page.evaluate(wanted => window.gallery.color(wanted), name);

/** Tab through the page from its top: what is wrong at each stop, and the controls it never came to. */
export const focusWalk = async (page: Page) => {
    await page.evaluate(() => window.gallery.startFocus());
    const faults: string[] = [];
    let stops = 0;
    for (; stops < 200; stops++) {
        await page.keyboard.press("Tab");
        const found = await page.evaluate(() => window.gallery.focusFaults());
        if (!found) break;
        faults.push(...found);
    }
    return {stops, faults: [...faults, ...(await page.evaluate(() => window.gallery.neverFocused())).map(name => `Tab never comes to ${name}`)]};
};

/** The on-screen keyboard over the lower part of the screen, as the browser tells it: only the visible part is smaller. */
export const setKeyboard = (page: Page, open: boolean) => page.evaluate(up => {
    const seen = window.visualViewport!;
    if (up) Object.defineProperty(seen, "height", {configurable: true, get: () => window.innerHeight - 300});
    else Reflect.deleteProperty(seen, "height");
    seen.dispatchEvent(new Event("resize"));
}, open);
