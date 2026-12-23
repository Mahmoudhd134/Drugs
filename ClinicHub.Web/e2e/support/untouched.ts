import {expect, type Page, test} from "@playwright/test";
import {animationsDone} from "./ux.ts";

/**
 * The parts' css can lie in the document of a page of today (it stays there after a new page was open) and change nothing
 * on it: every computed property of every element, read before and after the css is added to that same page, day and night.
 */

type Reader = { read: () => string[]; differences: (before: string[]) => string[] };
declare global {
    interface Window { untouched?: Reader }
}

const installReader = () => {
    if (window.untouched) return;
    const places = () => [...document.querySelectorAll("html, body, body *")].flatMap(element =>
        ([null, "::before", "::after", "::placeholder"] as const).filter(pseudo => {
            if (pseudo === null) return true;
            if (pseudo === "::placeholder") return element.hasAttribute("placeholder");
            return !["none", "normal"].includes(getComputedStyle(element, pseudo).content);
        }).map(pseudo => ({element, pseudo})));
    const names = [...getComputedStyle(document.body)];
    const valueOf = ({element, pseudo}: { element: Element; pseudo: string | null }) => {
        const style = getComputedStyle(element, pseudo);
        return names.map(name => style.getPropertyValue(name)).join("\n");
    };
    window.untouched = {
        read: () => places().map(valueOf),
        differences: before => places().flatMap((place, i) => {
            const now = valueOf(place).split("\n");
            const then = (before[i] ?? "").split("\n");
            const changed = names.filter((_, k) => now[k] !== then[k]);
            const {element, pseudo} = place;
            return changed.length === 0 ? [] : [`${element.tagName.toLowerCase()}.${element.className}${pseudo ?? ""}: ${changed.slice(0, 5).join(", ")}`];
        }),
    };
};

/** The address of the parts' built css, from the gallery's page. */
const sheetOf = async (page: Page) => {
    const html = await (await page.request.get("/__harness/ui/index.html")).text();
    const [, address] = /<link rel="stylesheet"[^>]*href="([^"]+)"/.exec(html) ?? [];
    expect(address, "the gallery's built css").toBeTruthy();
    return address;
};

/** What changes on the page when a sheet is added: elements with the properties, none expected of the parts' own. */
export const changesWith = async (page: Page, sheet: { href: string } | { css: string }) => {
    await page.evaluate(installReader);
    return page.evaluate(async sheet => {
        const reader = window.untouched!;
        const before = reader.read();
        // The page itself is still: else a difference would say nothing of the sheet
        const restless = reader.differences(before);
        if (restless.length > 0) return restless.map(line => `moves by itself: ${line}`);
        const added = document.createElement("href" in sheet ? "link" : "style");
        if ("href" in sheet) {
            Object.assign(added, {rel: "stylesheet", href: sheet.href});
            const loaded = new Promise((done, fail) => { added.onload = done; added.onerror = () => fail(new Error(`${sheet.href} not loaded`)); });
            document.head.append(added);
            await loaded;
        } else {
            added.textContent = sheet.css;
            document.head.append(added);
        }
        const changes = reader.differences(before);
        added.remove();
        return changes;
    }, sheet);
};

export const expectUntouchedByParts = async (page: Page, what: string) => {
    await test.step(`untouched by the parts' css: ${what}`, async () => {
        const href = await sheetOf(page);
        for (const colorScheme of ["light", "dark"] as const) {
            await page.emulateMedia({colorScheme});
            await animationsDone(page);
            expect(await changesWith(page, {href}), `${what}, ${colorScheme}`).toEqual([]);
        }
        await page.emulateMedia({colorScheme: null});
    });
};
