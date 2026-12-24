import {expect, type Locator, type Page} from "@playwright/test";
import type {FoundationTexts} from "./texts-foundation.ts";
import {hasBottomBar} from "./ui.ts";

/** Steps and checks of a trial clinic's frame and setup page (docs/features/foundation/tech.md "In the SPA"). */

const MARKS = /[\u200e\u200f\u061c\u2066-\u2069]/g;
/** A text as it is read: without the marks that only set its direction. */
export const read = (text: string | null) => (text ?? "").replace(MARKS, "").replace(/\s+/g, " ").trim();
const linesOf = async (menu: Locator) => (await menu.innerText()).split("\n").map(read).filter(Boolean);
export const namesOf = async (items: Locator) => (await items.allTextContents()).map(read);

/** The menu that is on the screen: in the bar, or at the bottom on phones and tablets. */
export const shownMenu = (page: Page, f: FoundationTexts, name: string) =>
    page.getByRole("navigation", {name, exact: true}).filter({has: page.getByText(f.menu[0], {exact: true})}).filter({visible: true});

/**
 * Everything the frame offers: the menu's names in order, and what the person's name opens. On phones and tablets the last ones
 * stand under «المزيد», the person's name between them and what it opens.
 */
export const readFrame = async (page: Page, f: FoundationTexts, menuName: string, person: string) => {
    const menu = shownMenu(page, f, menuName);
    await expect(menu).toHaveCount(1);
    const names = await namesOf(menu.getByRole("listitem"));
    const isBottom = hasBottomBar(page);
    await page.getByRole("button", {name: isBottom ? f.more : person, exact: true}).click();
    const opened = page.getByRole("menu");
    await expect(opened).toBeVisible();
    const lines = await linesOf(opened);
    await page.keyboard.press("Escape");
    await expect(opened).toHaveCount(0);
    if (!isBottom) return {menu: names, account: lines};
    expect(names.at(-1)).toBe(f.more);
    const at = lines.indexOf(person);
    expect(at, `${person} in «${f.more}»: ${lines.join(" | ")}`).toBeGreaterThanOrEqual(0);
    return {menu: [...names.slice(0, -1), ...lines.slice(0, at)], account: lines.slice(at + 1)};
};

export const setupLines = (page: Page) => page.getByRole("main").getByRole("listitem");
/** Their names, without what the modules say beside them: the name comes first, a link or plain text. */
export const setupNames = async (page: Page) =>
    (await setupLines(page).evaluateAll(lines => lines.map(line => line.querySelector("a, span")?.textContent ?? ""))).map(read);

/** What stands on a line after its name, by the names of the lines that have something there. */
export const besideSetupNames = async (page: Page) => {
    const lines = await setupLines(page).evaluateAll(all => all.map(line => {
        const name = line.querySelector("a, span")?.textContent ?? "";
        return [name, (line.textContent ?? "").replace(name, "")];
    }));
    return Object.fromEntries(lines.map(([name, rest]) => [read(name), read(rest)]).filter(([, rest]) => rest));
};

export const openMoreOptions = async (page: Page, f: FoundationTexts) => {
    const more = page.getByRole("button", {name: f.moreOptions, exact: true});
    await more.click();
    await expect(more).toHaveAttribute("aria-expanded", "true");
};

/** Every text of `elements` can be read: scrolled to the middle of the screen, nothing lies over any of its lines. */
export const expectUncovered = async (elements: Locator, what: string) => {
    const covered = await elements.evaluateAll(all => all.flatMap(element => {
        element.scrollIntoView({block: "center", behavior: "instant"});
        const words = document.createRange();
        words.selectNodeContents(element);
        return [...words.getClientRects()].filter(({width, height}) => width > 1 && height > 1).flatMap(rect => [.1, .5, .9].flatMap(part => {
            const top = document.elementFromPoint(rect.left + rect.width * part, rect.top + rect.height / 2);
            return top && (element.contains(top) || top.contains(element)) ? []
                : [`«${element.textContent}» under ${top ? `${top.tagName} «${(top.textContent ?? "").slice(0, 30)}»` : "nothing"}`];
        }));
    }));
    expect([...new Set(covered)], `${what}: nothing covers a name`).toEqual([]);
};

/**
 * Tab from the top of a page just loaded: the words of each thing it stops at, `count` of them. Each is on the screen and
 * nothing lies over it. `onStop` is called at each, e.g. to press Enter there.
 */
export const tabThrough = async (page: Page, count: number, onStop: (words: string) => Promise<void> = async () => undefined) => {
    const stops: string[] = [];
    while (stops.length < count) {
        await page.keyboard.press("Tab");
        const {words, isSeen} = await page.evaluate(() => {
            const element = document.activeElement!;
            const rect = element.getBoundingClientRect();
            const top = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
            return {words: element === document.body ? "(nothing)" : element.textContent, isSeen: element.contains(top)};
        });
        stops.push(read(words));
        expect(isSeen, `«${stops.at(-1)}» is seen while it has the focus`).toBe(true);
        await onStop(stops.at(-1)!);
    }
    return stops;
};
