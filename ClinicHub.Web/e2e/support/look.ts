import fs from "node:fs";
import {inflateSync} from "node:zlib";
import {expect, type Page, type Route} from "@playwright/test";

/** What a clinic's look is on the screen (docs/features/foundation/tech.md "The look"): the agreed colours, the drawn ones, and what was drawn meanwhile. */

type Agreed = { full: { choices: { colour: string }; theme: Record<"light" | "dark", Record<string, string>> }[] };
const agreed = JSON.parse(fs.readFileSync(new URL("../../src/ui/theme/derive.expected.json", import.meta.url), "utf8")) as Agreed;
/** The bar's agreed colour. */
const barOf = (colour: string, time: "light" | "dark" = "light") => agreed.full.find(({choices}) => choices.colour === colour)!.theme[time].bar;

export const BARS = {
    nasim: barOf("#07495d"), nabd: barOf("#8d1c4c"),
    /** Before a look is known */
    greys: barOf("#808080"),
    /** Of `nasim` with this colour */
    green: barOf("#2e7d32"),
    /** Of `nabd` with this colour, by day and at night */
    red: barOf("#c8102e"), redAtNight: barOf("#c8102e", "dark"),
};
export const GREEN = "#2E7D32";
export const RED = "#C8102E";

/** The colour on the screen at the corner of the bar, whatever draws it, as `#rrggbb`. */
const barOnScreen = async (page: Page) => {
    const png = await page.screenshot({clip: {x: 2, y: 2, width: 1, height: 1}, scale: "css"});
    const parts: Buffer[] = [];
    for (let at = 8; at < png.length; at += 12 + png.readUInt32BE(at))
        if (png.toString("latin1", at + 4, at + 8) === "IDAT") parts.push(png.subarray(at + 8, at + 8 + png.readUInt32BE(at)));
    // One point: its line's filter, then red, green and blue
    return `#${inflateSync(Buffer.concat(parts)).subarray(1, 4).toString("hex")}`;
};
export const expectBar = (page: Page, colour: string, what: string) =>
    expect.poll(() => barOnScreen(page), {message: `${what}: the bar on the screen`}).toBe(colour);

/** Holds every request to `url` until the test says how it is answered. */
export const holdRequests = async (page: Page, url: string) => {
    let answer!: (how: (route: Route) => Promise<void>) => void;
    let tell!: () => void;
    const how = new Promise<(route: Route) => Promise<void>>(resolve => { answer = resolve; });
    const asked = new Promise<void>(resolve => { tell = resolve; });
    await page.route(url, async route => {
        tell();
        await (await how)(route);
    });
    return {asked, pass: () => answer(route => route.continue()), cut: () => answer(route => route.abort("connectionrefused"))};
};

declare global {
    interface Window { drawnLooks?: string[] }
}
/** From now on, also after a load, notes the bar's colour and which of `names` stands in it with which letter, on every frame that differs from the one before. */
export const watchLooks = async (page: Page, names: string[] = []) => {
    const watch = (names: string[]) => {
        const drawn: string[] = window.drawnLooks = [];
        const step = () => {
            const place = document.querySelector("[data-clinic-ui]") ?? document.querySelector("#clinic-first-paint");
            const banner = place?.querySelector("header, [role=banner]");
            const now = place ? [
                getComputedStyle(place).getPropertyValue("--bar").trim(),
                ...banner && names.length ? [banner.querySelector("[aria-hidden=true]")?.textContent?.trim(), ...names.filter(name => banner.textContent?.includes(name))] : [],
            ].join(" ") : "none";
            if (drawn.at(-1) !== now) drawn.push(now);
            requestAnimationFrame(step);
        };
        step();
    };
    await page.addInitScript(watch, names);
    if (page.url().startsWith("http")) await page.evaluate(watch, names);
};
/** What was drawn since the page loaded or `watchLooks` was called, in order. */
export const drawnLooks = (page: Page) => page.evaluate(() => window.drawnLooks!);

/** As a device that never was in a clinic. */
export const forgetLooks = (page: Page) => page.evaluate(() => {
    for (const key of Object.keys(localStorage)) if (key.startsWith("clinichub.clinicLook.")) localStorage.removeItem(key);
});
