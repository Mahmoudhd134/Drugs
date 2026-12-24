import {expect, type Page, test} from "@playwright/test";
import {animationsDone} from "./ux.ts";

/**
 * The parts' css can lie in the document of a page of today (it stays there after a new page was open) and change nothing
 * on it: every computed property of every element and its place on the screen, read before and after the css is added to that same page, day and night.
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
    // The browser reports a margin of `auto` as 0 until its next full layout: the element's place on the screen says it instead
    // A name that only an `@property` rule makes is no property of the page: with the css added later it isn't read either
    const registered = new Set([...document.styleSheets].filter(sheet => !sheet.href || new URL(sheet.href).origin === location.origin)
        .flatMap(sheet => [...sheet.cssRules]).filter(rule => rule instanceof CSSPropertyRule).map(rule => rule.name));
    const names = [...getComputedStyle(document.body)].filter(name => !name.startsWith("margin") && !registered.has(name));
    const valueOf = ({element, pseudo}: { element: Element; pseudo: string | null }) => {
        const style = getComputedStyle(element, pseudo);
        const {x, y, width, height} = element.getBoundingClientRect();
        return [[x, y, width, height].join(" "), ...names.map(name => style.getPropertyValue(name))].join("\n");
    };
    window.untouched = {
        read: () => places().map(valueOf),
        differences: before => places().flatMap((place, i) => {
            const now = valueOf(place).split("\n");
            const then = (before[i] ?? "").split("\n");
            const changed = ["its place", ...names].filter((_, k) => now[k] !== then[k]);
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

/**
 * What changes on the page when a sheet is added, or when the parts' css that is there already is taken out (`leftover`):
 * elements with the properties, none expected of the parts' own.
 */
export const changesWith = async (page: Page, sheet: { href: string } | { css: string } | { leftover: true }) => {
    await page.evaluate(installReader);
    return page.evaluate(async sheet => {
        const reader = window.untouched!;
        await document.fonts.ready;
        // A page that just opened still gets its own styles: the comparison starts when nothing changed for 10 frames
        const frame = () => new Promise(requestAnimationFrame);
        let before = reader.read();
        for (let still = 0, frames = 0; still < 10; still++) {
            await frame();
            const moved = reader.differences(before);
            if (moved.length === 0) continue;
            if (++frames > 100) return moved.map(line => `never comes to rest: ${line}`);
            before = reader.read();
            still = -1;
        }
        if ("leftover" in sheet) {
            const left = [...document.styleSheets].filter(one => (!one.href || new URL(one.href).origin === location.origin) && [...one.cssRules].some(rule => rule.cssText.includes("data-clinic-ui")));
            for (const one of left) one.disabled = true;
            const changes = reader.differences(before);
            for (const one of left) one.disabled = false;
            return left.length === 0 ? ["none of the parts' css is on the page"] : changes;
        }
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

/** An ordinary page after a trial clinic was open in the same tab: what that one left behind changes nothing, day and night. */
export const expectUntouchedByLeftover = async (page: Page, what: string) => {
    await test.step(`untouched by what is left of the trial clinic: ${what}`, async () => {
        for (const colorScheme of ["light", "dark"] as const) {
            await page.emulateMedia({colorScheme});
            await animationsDone(page);
            expect(await changesWith(page, {leftover: true}), `${what}, ${colorScheme}`).toEqual([]);
        }
        await page.emulateMedia({colorScheme: null});
    });
};
