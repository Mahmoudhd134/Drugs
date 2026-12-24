/**
 * node tools/ui-checks/page.mjs <pictures folder> <WxH[,WxH]> <address> ...
 * Opens every address at every size, saves a picture and prints what is wrong: script errors, sideways scroll, small
 * targets, cut text, controls off the screen, axe WCAG 2.2 AA.
 *   DARK=1 night · LOOK=nabd another look on every UiRoot · FOCUS=1 Tab through the page and name covered controls ·
 *   FULL=1 the whole page · NOAXE=1 · MOTION=1 keep movement
 * Exit code 1 when anything is wrong.
 */
import {mkdirSync} from "node:fs";
import {join} from "node:path";
import AxeBuilder from "@axe-core/playwright";
import {chromium} from "@playwright/test";

const {DARK, LOOK, FOCUS, FULL, NOAXE, MOTION} = process.env;
const [out, sizes, ...addresses] = process.argv.slice(2);
if (!out || !sizes || addresses.length === 0) throw new Error("usage: page.mjs <pictures folder> <WxH[,WxH]> <address> ...");
mkdirSync(out, {recursive: true});

/** Runs in the page. */
const inspect = () => {
    const visible = e => {
        const style = getComputedStyle(e);
        const box = e.getBoundingClientRect();
        return style.visibility !== "hidden" && box.width > 1 && box.height > 1 && e.checkVisibility({opacityProperty: true});
    };
    const nameOf = e => (e.getAttribute("aria-label") || e.innerText || e.id || e.tagName).trim().slice(0, 40).replace(/\s+/g, " ");
    const controls = [...document.querySelectorAll('button,a[href],input,select,textarea,[role=button],[role=tab],[role=menuitem],[tabindex="0"]')].filter(visible)
        // The browser's own fields behind a drawn control
        .filter(e => !e.closest("[aria-hidden=true]"));
    const root = document.querySelector("[data-clinic-ui]") ?? document.documentElement;
    const least = parseFloat(getComputedStyle(root).getPropertyValue("--target")) || 24;

    const small = [];
    const off = [];
    for (const control of controls) {
        const box = (control.closest("label") ?? control).getBoundingClientRect();
        // The pressed area may be bigger than the thing (press-area)
        const area = getComputedStyle(control, "::after");
        const [width, height] = [Math.max(box.width, parseFloat(area.inlineSize) || 0), Math.max(box.height, parseFloat(area.blockSize) || 0)];
        if (width < least - .5 || height < least - .5) small.push(`${nameOf(control)} ${Math.round(width)}x${Math.round(height)}, needs ${least}`);
        if (control.closest("[inert]")) continue;
        const own = control.getBoundingClientRect();
        if (own.left < -1 || own.right > innerWidth + 1) off.push(`${nameOf(control)} ${Math.round(own.left)}..${Math.round(own.right)}`);
    }
    const cut = [...document.querySelectorAll("body *")].filter(e => {
        if (!visible(e) || ![...e.childNodes].some(node => node.nodeType === 3 && node.data.trim())) return false;
        const style = getComputedStyle(e);
        return /hidden|clip/.test(style.overflowX + style.overflowY) && (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 2);
    }).map(nameOf);
    const wide = document.documentElement.scrollWidth;
    return {sideways: wide > innerWidth + 1 ? [`${wide} > ${innerWidth}`] : [], small: [...new Set(small)], off: [...new Set(off)], cut: [...new Set(cut)]};
};

/** Tab through the page: the focused controls that something lies over. */
const coveredByOthers = async page => {
    const covered = new Set();
    for (let i = 0; i < 100; i++) {
        await page.keyboard.press("Tab");
        const name = await page.evaluate(() => {
            const e = document.activeElement;
            if (!e || e === document.body) return null;
            const box = e.getBoundingClientRect();
            const seen = [[.5, .5], [.1, .5], [.9, .5], [.5, .15], [.5, .85]].some(([x, y]) => {
                const hit = document.elementFromPoint(box.left + box.width * x, box.top + box.height * y);
                return hit && (e.contains(hit) || e.closest("label")?.contains(hit));
            });
            return seen ? "" : (e.getAttribute("aria-label") || e.innerText || e.id || e.tagName).trim().slice(0, 40);
        });
        if (name === null) break;
        if (name) covered.add(name);
    }
    return [...covered];
};

// BROWSER=msedge: an installed browser instead of the one Playwright brings
const browser = await chromium.launch({channel: process.env.BROWSER});
const check = async (address, size) => {
    const [width, height] = size.split("x").map(Number);
    const context = await browser.newContext({
        viewport: {width, height}, deviceScaleFactor: width < 600 ? 2 : 1, hasTouch: width < 768,
        colorScheme: DARK ? "dark" : "light", reducedMotion: MOTION ? "no-preference" : "reduce",
    });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("requestfailed", request => errors.push(`${request.url()} ${request.failure()?.errorText}`));
    await page.goto(address);
    if (LOOK) await page.evaluate(look => document.querySelectorAll("[data-clinic-ui]").forEach(e => e.setAttribute("data-clinic-ui", look)), LOOK);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(400);
    const picture = `${new URL(address).pathname}${new URL(address).search}${new URL(address).hash}`.replace(/[^\w-]+/g, "_").replace(/^_/, "") +
        `-${size}${LOOK ? `-${LOOK}` : ""}${DARK ? "-night" : ""}.png`;
    await page.screenshot({path: join(out, picture), fullPage: Boolean(FULL)});
    const found = {errors, ...await page.evaluate(inspect)};
    if (FOCUS) found.covered = await coveredByOthers(page);
    if (!NOAXE) {
        const {violations} = await new AxeBuilder({page}).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
        found.axe = violations.map(v => `${v.id} x${v.nodes.length}: ${v.nodes.slice(0, 4).map(node => node.target.join(" ")).join(" | ")}`);
    }
    await context.close();
    return {picture, ...Object.fromEntries(Object.entries(found).filter(([, list]) => list.length > 0))};
};

const jobs = addresses.flatMap(address => sizes.split(",").map(size => [address, size]));
const results = [];
await Promise.all(Array.from({length: 4}, async () => {
    for (let job = jobs.shift(); job; job = jobs.shift()) {
        const [address, size] = job;
        results.push(await check(address, size).catch(error => ({address, size, failed: [error.message]})));
    }
}));
await browser.close();
const wrong = results.filter(result => Object.keys(result).length > 1);
for (const result of wrong) console.log(JSON.stringify(result, null, 1));
console.log(`${results.length} pictures in ${out}, ${wrong.length} with something wrong`);
process.exitCode = wrong.length > 0 ? 1 : 0;
