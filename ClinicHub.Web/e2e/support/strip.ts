import {expect, type Locator, type Page} from "@playwright/test";
import type {Lang} from "./texts.ts";

/**
 * The strip of a trial copy (docs/features/operations/tech.md "The strip"). The run's API is a real copy, so the answer of
 * `GET /deployment` is changed in the browser: no second server is needed.
 */

/** Its sentence, as the business document writes it (English: `locales/en`). */
export const STRIP_TEXTS: Record<Lang, string> = {
    ar: "نسخة تجربة. لا تكتب فيها بيانات مريض حقيقي.",
    en: "Trial copy. Don't enter real patient data.",
};

/** Answers `GET /deployment` from now on; change `isTrialCopy`, then load a page, for the other kind of copy. */
export const serveDeployment = async (page: Page, isTrialCopy: boolean) => {
    const deployment = {isTrialCopy};
    await page.route("**/api/v1/deployment", route => route.fulfill({json: {isTrialCopy: deployment.isTrialCopy}}));
    return deployment;
};

/** The strip, by its sentence: not by role, since an open window hides the rest of the page from the accessibility tree. */
export const stripOf = (page: Page, lang: Lang): Locator => page.getByText(STRIP_TEXTS[lang], {exact: true});

/**
 * What is wrong with the strip on the screen now: it isn't once at the top over the whole width, its sentence isn't whole,
 * something lies over it, or it lies over a button or a field. Once the page is scrolled, what scrolled away under it doesn't
 * count, only what stays in its place: the app bar, a window, a menu, the drawer, a toast, a stuck panel. `beside`: a text that
 * must be on the screen at the same moment (a toast leaves by itself).
 */
const stripProblems = (page: Page, lang: Lang, beside?: string) => page.evaluate(({sentence, beside}) => {
    const found: string[] = [];
    const strips = [...document.querySelectorAll<HTMLElement>("body *")]
        .filter(e => e.childElementCount === 0 && e.textContent?.trim() === sentence && e.checkVisibility());
    if (strips.length !== 1) return [`${strips.length} strips on the screen`];
    const [strip] = strips;
    const bar = strip.getBoundingClientRect();
    const width = document.documentElement.clientWidth;
    if (Math.abs(bar.top) > 1 || Math.abs(bar.left) > 1 || Math.abs(bar.right - width) > 1) {
        found.push(`the strip is at ${bar.left}, ${bar.top}, up to ${bar.right} of ${width} px`);
    }

    const range = document.createRange();
    range.selectNodeContents(strip);
    for (const line of range.getClientRects()) {
        if (line.left < 0 || line.right > width || line.top < bar.top - 1 || line.bottom > bar.bottom + 1) {
            found.push(`a line of the sentence is cut: ${line.left}–${line.right} px, ${line.top}–${line.bottom} px`);
        }
    }

    const name = (e: Element) => `${e.tagName.toLowerCase()} «${(e.getAttribute("aria-label") ?? e.textContent ?? "").trim().slice(0, 40)}»`;
    for (const x of [0.02, 0.25, 0.5, 0.75, 0.98]) {
        for (const y of [0.1, 0.5, 0.9]) {
            const top = document.elementFromPoint(bar.left + bar.width * x, bar.top + bar.height * y);
            if (top !== strip) found.push(`the strip is covered by ${top ? name(top) : "nothing known"}`);
        }
    }

    // Stays where it is while the page scrolls: fixed, or stuck at its own `top`
    const stays = (element: Element) => {
        for (let e: Element | null = element; e && e !== document.body; e = e.parentElement) {
            const {position, top} = getComputedStyle(e);
            if (position === "fixed") return true;
            if (position === "sticky" && Math.abs(e.getBoundingClientRect().top - parseFloat(top)) <= 1) return true;
        }
        return false;
    };
    // The part on the screen: the box cut by every scrolling or clipping ancestor
    const shown = (element: Element) => {
        const box = element.getBoundingClientRect();
        let [left, top, right, bottom] = [box.left, box.top, box.right, box.bottom];
        for (let e = element; e.parentElement && e.parentElement !== document.body; e = e.parentElement) {
            if (getComputedStyle(e).position === "fixed") break;
            const parent = e.parentElement;
            if (getComputedStyle(parent).overflowY === "visible") continue;
            const cut = parent.getBoundingClientRect();
            [left, top, right, bottom] = [Math.max(left, cut.left), Math.max(top, cut.top), Math.min(right, cut.right), Math.min(bottom, cut.bottom)];
        }
        return {left, top, right, bottom};
    };
    const controls = [...document.querySelectorAll("a[href], button, input, select, textarea, [contenteditable=true], "
        + "[role=button], [role=combobox], [role=menuitem], [role=option], [role=tab], [role=treeitem]")]
        .filter(e => e.checkVisibility({opacityProperty: true, visibilityProperty: true}));
    if (!controls.length) found.push("no button or field on the screen: nothing was checked");
    for (const control of controls) {
        if (window.scrollY > 0 && !stays(control)) continue;
        const box = shown(control);
        const over = Math.min(box.bottom, bar.bottom) - Math.max(box.top, bar.top);
        if (box.right - box.left > 1 && box.bottom - box.top > 1 && over > 1) found.push(`the strip covers ${Math.round(over)} px of ${name(control)}`);
    }

    if (beside && ![...document.querySelectorAll("[role=status]")].some(e => e.textContent?.includes(beside) && e.checkVisibility())) {
        found.push(`«${beside}» isn't on the screen`);
    }
    return found;
}, {sentence: STRIP_TEXTS[lang], beside});

/** The strip is whole at the top of the screen, covers no button and no field, and nothing covers it. */
export const expectStripClear = async (page: Page, lang: Lang, what: string, options: { beside?: string } = {}) => {
    await expect.poll(() => stripProblems(page, lang, options.beside), {message: `the strip: ${what}`}).toEqual([]);
};

/** Scrolls the page to its end; returns how far that is. */
export const scrollToEnd = (page: Page) => page.evaluate(() => {
    window.scrollTo(0, document.documentElement.scrollHeight);
    return window.scrollY;
});

export const scrollToTop = (page: Page) => page.evaluate(() => window.scrollTo(0, 0));

/** No strip, and no place kept for one: the page's own bar starts at the very top, and the strip's height isn't known to the page. */
export const expectNoStrip = async (page: Page, lang: Lang, what: string) => {
    await expect(page.locator("header"), `${what}: shown`).toBeVisible();
    await expect(stripOf(page, lang), `${what}: no strip`).toHaveCount(0);
    expect(await page.evaluate(() => ({
        bar: document.querySelector("header")!.getBoundingClientRect().top + window.scrollY,
        height: getComputedStyle(document.documentElement).getPropertyValue("--trial-strip-height"),
    })), `${what}: no place kept`).toEqual({bar: 0, height: ""});
};

/** Where everything of the page is: each button, field, heading, bar and the page itself, by its box. */
export const placesOf = (page: Page) => page.evaluate(() =>
    [...document.querySelectorAll("html, header, main, nav, h1, h2, button, input, a[href]")].map(e => {
        const box = e.getBoundingClientRect();
        return `${e.tagName.toLowerCase()} ${[box.left, box.top, box.width, box.height].map(Math.round).join(" ")}`;
    }));
