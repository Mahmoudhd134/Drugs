import {inflateSync} from "node:zlib";
import type {Page} from "@playwright/test";
import {expect, test} from "../support/fixtures.ts";
import {colorOf, expectNear, fromStart, logOf, onlyOnce, openScene, type Rect, rectOf, settle, SIZES, tell, type GallerySettings} from "../support/gallery.ts";
import type {Lang} from "../support/texts.ts";
import {noHorizontalScroll} from "../support/ux.ts";

// The list and its line in a browser: docs/design/ui-parts.md, docs/design/clinic-ui/reference/pages.md L11 to L14. Its scene:
// e2e/harness/ui/scenes/ListScene.tsx, where the page puts no guard round the list.

const START = new Date("2026-12-24T18:00:00");
type Spot = readonly [x: number, y: number];
type Way = (page: Page, spot: Spot) => Promise<void>;
const byMouse: Way = (page, spot) => page.mouse.click(...spot);
const byTouch: Way = (page, spot) => page.touchscreen.tap(...spot);

/** The clock is stopped: every second is counted here. */
const openStopped = async (page: Page, scene: string, settings: GallerySettings = {}) => {
    await page.clock.install({time: START});
    await page.clock.pauseAt(new Date(START.getTime() + 1_000));
    await openScene(page, scene, settings);
};
const button = (page: Page, name: string) => page.getByRole("button", {name, exact: true});
const middleOf = async (page: Page, name: string): Promise<Spot> => {
    const {left, right, top, bottom} = await rectOf(button(page, name));
    return [(left + right) / 2, (top + bottom) / 2];
};
/** The name of the button that lies there now: without one a test of a second press proves nothing. */
const nameAt = async (page: Page, spot: Spot) => {
    await settle(page);
    return page.evaluate(([x, y]) => {
        const found = document.elementFromPoint(x, y)?.closest("button");
        return found ? found.getAttribute("aria-label") ?? found.textContent ?? "" : "";
    }, spot);
};

const pressAgain = (press: Way) => async ({page}: { page: Page }) => {
    await openStopped(page, "Patients", {wait: 300});
    const [act, name] = [await middleOf(page, "أدخل علي حسن"), await middleOf(page, "علي حسن")];
    await press(page, act);
    await page.clock.runFor(300);
    await expect(button(page, "علي حسن"), "the line is gone").toHaveCount(0);
    expect(await nameAt(page, act), "the next person's button came there").toBe("أدخل منى");
    let now = 0;
    for (const at of [0, 120, 450, 1_500, 2_900]) {
        await page.clock.runFor(at - now);
        now = at;
        // On the button, and anywhere else on the line that came there
        for (const spot of [act, name]) await press(page, spot);
        expect(await logOf(page), `pressed after ${at} ms: nothing`).toEqual(["enter 1"]);
    }
    await page.clock.runFor(100);
    await press(page, act);
    await expect.poll(() => logOf(page), {message: "at 3 seconds it acts"}).toEqual(["enter 1", "enter 2"]);
    await page.clock.resume();
};
const afterOneThatOpened = (press: Way) => async ({page}: { page: Page }) => {
    await openStopped(page, "Patients, the act only opens");
    await press(page, await middleOf(page, "أدخل علي حسن"));
    await expect.poll(() => logOf(page)).toEqual(["enter 1"]);
    await press(page, await middleOf(page, "أدخل كريم عادل"));
    await expect.poll(() => logOf(page), {message: "another line acts at once"}).toEqual(["enter 1", "enter 4"]);
    await page.clock.resume();
};

/** Wherever the line is pressed, but on a button of its own, it opens once. */
const besideTheName = (press: Way, scene: string, opened: string) => async ({page}: { page: Page }) => {
    await openStopped(page, scene);
    const line = page.locator('[data-line="2"]');
    const {left, right, top, bottom} = await rectOf(line);
    const spots: [what: string, spot: Spot][] = [["the line's last point before its end", [left + 3, (top + bottom) / 2]], ["its first point", [right - 3, (top + bottom) / 2]]];
    for (const id of ["age", "state"]) {
        const part = await rectOf(line.getByTestId(id));
        spots.push([`its ${id}`, [(part.left + part.right) / 2, (part.top + part.bottom) / 2]]);
    }
    const expected: string[] = [];
    for (const [what, spot] of spots) {
        await press(page, spot);
        expected.push(opened);
        await expect.poll(() => logOf(page), {message: `by ${what}`}).toEqual(expected);
        // Past a double press
        await page.clock.runFor(1_000);
    }
    await page.clock.resume();
};

type Row = Record<"number" | "name" | "age" | "state" | "act", Rect>;
const PEOPLE = {
    ar: {short: ["علي حسن", "كريم عادل", "نعمة فتحي"], long: "محمود إبراهيم مصطفى الشافعي الأنصاري", reason: "حالة مستعجلة", ahead: "كريم عادل", act: "أدخل"},
    en: {short: ["Ali Hassan", "Karim Adel", "Neama Fathy"], long: "Abdelrahman Mahmoud Abdelaziz Ibrahim Elshafei", reason: "Urgent", ahead: "Karim Adel", act: "Send in"},
} as const;
const lineOf = (page: Page, name: string) => page.getByRole("main").getByRole("listitem").filter({has: button(page, name)});
const rowOf = async (page: Page, name: string, lang: Lang): Promise<Row> => {
    const line = lineOf(page, name);
    const [number, age, state] = await Promise.all(["number", "age", "state"].map(id => rectOf(line.getByTestId(id))));
    return {number, age, state, name: await rectOf(button(page, name)), act: await rectOf(button(page, `${PEOPLE[lang].act} ${name}`))};
};
const isBeside = (a: Rect, b: Rect) => Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > Math.min(a.height, b.height) / 2;

/** The points of a row of the screen, one pixel high, as `rgb(r, g, b)`. */
const pointsOf = async (page: Page, {x, y, width}: { x: number; y: number; width: number }) => {
    const png = await page.screenshot({clip: {x, y, width, height: 1}, scale: "css"});
    const parts: Buffer[] = [];
    for (let at = 8; at < png.length; at += 12 + png.readUInt32BE(at))
        if (png.toString("latin1", at + 4, at + 8) === "IDAT") parts.push(png.subarray(at + 8, at + 8 + png.readUInt32BE(at)));
    const [filter, ...bytes] = inflateSync(Buffer.concat(parts));
    // 2: red, green and blue; 6: and how opaque
    const size = png[25] === 6 ? 4 : 3;
    // A picture of one line: a filter can only look at the point before
    const share = filter === 1 || filter === 4 ? 1 : filter === 3 ? .5 : 0;
    for (let at = size; at < bytes.length; at++) bytes[at] = (bytes[at] + Math.floor(bytes[at - size] * share)) & 255;
    return Array.from({length: bytes.length / size}, (_, index) => `rgb(${bytes.slice(index * size, index * size + 3).join(", ")})`);
};

test.describe("Parts: a list and its lines @area:ux", () => {
    onlyOnce();

    test("by mouse, the place of a line that went is deaf for 3 seconds, though the page put no guard round the list @PART-289", pressAgain(byMouse));
    test("by mouse, after an act that only opened another line acts at once @PART-289", afterOneThatOpened(byMouse));

    test("by mouse, a press anywhere on a line beside its name opens it, once @PART-287", besideTheName(byMouse, "Patients", "open 2"));
    test("by mouse, a press anywhere on a line beside its link follows it, once @PART-287", besideTheName(byMouse, "Patients, the names are links", "go ?patient=2"));

    for (const [name, key] of [["Enter", "Enter"], ["Space", " "]] as const) {
        test(`${name} on the line that came there does nothing for a second, then it acts @PART-289`, async ({page}) => {
            await openStopped(page, "Patients", {wait: 300});
            await button(page, "أدخل علي حسن").focus();
            await page.keyboard.press(key);
            await page.clock.runFor(300);
            await expect(button(page, "علي حسن"), "the line is gone").toHaveCount(0);
            const next = button(page, "أدخل منى");
            let now = 0;
            for (const at of [0, 450, 900]) {
                await page.clock.runFor(at - now);
                now = at;
                await next.focus();
                await page.keyboard.press(key);
                expect(await logOf(page), `pressed after ${at} ms: nothing`).toEqual(["enter 1"]);
            }
            await page.clock.runFor(150);
            await next.focus();
            await page.keyboard.press(key);
            await expect.poll(() => logOf(page), {message: "after a second it acts"}).toEqual(["enter 1", "enter 2"]);
            await page.clock.resume();
        });

        test(`${name} after an act that only opened acts on another line at once @PART-289`, async ({page}) => {
            await openStopped(page, "Patients, the act only opens");
            for (const person of ["علي حسن", "كريم عادل"]) {
                await button(page, `أدخل ${person}`).focus();
                await page.keyboard.press(key);
            }
            await expect.poll(() => logOf(page)).toEqual(["enter 1", "enter 4"]);
            await page.clock.resume();
        });
    }

    for (const lang of ["ar", "en"] as const) {
        const people = PEOPLE[lang];
        for (const size of ["small", "phone"] as const) {
            test(`${SIZES[size].width} px, ${lang}: a line has two rows, the number at the start and the act at the end; a name of five words wraps whole @PART-293`, async ({page}) => {
                await page.setViewportSize(SIZES[size]);
                await openScene(page, "Patients", {lang});
                await settle(page);
                for (const name of [...people.short, people.long]) {
                    const row = await rowOf(page, name, lang);
                    const at = (rect: Rect) => fromStart(rect, lang, SIZES[size].width);
                    expect(row.state.top, `${name}: the state is on the second row`).toBeGreaterThanOrEqual(row.name.bottom - 2);
                    expect(at(row.number).end, `${name}: the number stands before the name`).toBeLessThanOrEqual(at(row.name).start + 1);
                    expect(at(row.number).end, `${name}: and before the state`).toBeLessThanOrEqual(at(row.state).start + 1);
                    for (const part of ["name", "age", "state"] as const)
                        expect(at(row.act).start, `${name}: the act stands at the end, after the ${part}`).toBeGreaterThanOrEqual(at(row[part]).end - 1);
                    if (name === people.long) continue;
                    // The smallest phone may have no room for both beside the button: then the age is the next thing under the name
                    const room = at(row.act).start - at(row.name).start;
                    if (size === "phone" || row.name.width + row.age.width + 24 <= room || isBeside(row.age, row.name))
                        expect(isBeside(row.age, row.name), `${name}: the age is on the first row`).toBe(true);
                    else {
                        expect(row.age.top, `${name}: the age is under the name`).toBeGreaterThanOrEqual(row.name.bottom - 2);
                        expect(row.age.bottom, `${name}: and over the state`).toBeLessThanOrEqual(row.state.top + 2);
                        expectNear(at(row.age).start, at(row.name).start, `${name}: its age begins where the name does`);
                    }
                }
                const ahead = lineOf(page, people.ahead);
                const reason = await rectOf(ahead.getByText(people.reason, {exact: true}));
                expect(reason.top, "the reason is on the second row").toBeGreaterThanOrEqual((await rowOf(page, people.ahead, lang)).name.bottom - 2);
                await expect(button(page, people.long)).toHaveText(people.long);
                expect(await page.evaluate(() => window.gallery.layoutFaults()), "nothing is cut").toEqual([]);
                await noHorizontalScroll(page, `${SIZES[size].width} px, ${lang}`);
            });
        }

        for (const size of ["tablet", "computer"] as const) {
            test(`${SIZES[size].width} px, ${lang}: a line is one row, and its columns stand under each other @PART-293`, async ({page}) => {
                await page.setViewportSize(SIZES[size]);
                await openScene(page, "Patients", {lang});
                await settle(page);
                const rows = [];
                for (const name of [...people.short, people.long]) rows.push({name, row: await rowOf(page, name, lang)});
                const at = (rect: Rect) => fromStart(rect, lang, SIZES[size].width);
                const order = ["number", "name", "age", "state", "act"] as const;
                for (const {name, row} of rows) {
                    for (const part of order) expect(isBeside(row[part], row.name), `${name}: the ${part} is on the one row`).toBe(true);
                    for (const [index, part] of order.slice(1).entries())
                        expect(at(row[part]).start, `${name}: the ${part} comes after the ${order[index]}`).toBeGreaterThanOrEqual(at(row[order[index]]).end - 1);
                    for (const part of ["name", "age", "state", "act"] as const)
                        expectNear(at(row[part]).start, at(rows[0].row[part]).start, `${name}: its ${part} stands under the first line's`);
                }
                await expect(button(page, people.long)).toHaveText(people.long);
                expect(await page.evaluate(() => window.gallery.layoutFaults()), "nothing is cut").toEqual([]);
                await noHorizontalScroll(page, `${SIZES[size].width} px, ${lang}`);
            });
        }

        for (const [size, least] of [["computer", 10], ["phone", 5]] as const) {
            test(`${SIZES[size].width}×${SIZES[size].height}, ${lang}: at least ${least} lines are whole on the screen, with a strip and a line of facts over them @PART-294`, async ({page}) => {
                await page.setViewportSize(SIZES[size]);
                await openScene(page, "Patients", {lang});
                await settle(page);
                const lines = page.getByRole("main").getByRole("list").filter({has: button(page, people.short[0])}).getByRole("listitem");
                await expect(lines).toHaveCount(15);
                const seen = await lines.evaluateAll(all => all.filter(line => window.gallery.covered(line) === null).length);
                expect(seen).toBeGreaterThanOrEqual(least);
            });
        }

        test(`${lang}: the line whose panel is open has a bar in the main colour at its start side, on a ground of its own; the others don't @PART-292`, async ({page}) => {
            await page.setViewportSize(SIZES.computer);
            await openScene(page, "Patients", {lang});
            const [bar, ground] = [await colorOf(page, "main"), await colorOf(page, "surface-quiet")];
            /** The first points from the list's start side, in the middle of the line, and the grounds that fill the line. */
            const markOf = async (name: string) => {
                await settle(page);
                const line = lineOf(page, name);
                const list = await rectOf(line.locator("xpath=.."));
                const {top, bottom} = await rectOf(line);
                const points = await pointsOf(page, {x: Math.round(lang === "ar" ? list.right - 24 : list.left), y: Math.round((top + bottom) / 2), width: 24});
                const grounds = await line.evaluate(element => [element, ...element.querySelectorAll("*")]
                    .filter(one => one.getBoundingClientRect().width > element.getBoundingClientRect().width * .9).map(one => getComputedStyle(one).backgroundColor));
                return {hasBar: points.includes(bar), hasGround: grounds.includes(ground)};
            };
            const [first, second] = people.short;
            expect(await markOf(first)).toEqual({hasBar: false, hasGround: false});
            await tell(page, {open: 1});
            await expect.poll(() => markOf(first)).toEqual({hasBar: true, hasGround: true});
            expect(await markOf(second)).toEqual({hasBar: false, hasGround: false});
            await tell(page, {open: null});
            await expect.poll(() => markOf(first)).toEqual({hasBar: false, hasGround: false});
        });
    }
});

test.describe("Parts: a list and its lines, by touch @area:ux", () => {
    onlyOnce("ar-phone");

    test("the place of a line that went is deaf for 3 seconds, though the page put no guard round the list @PART-289", pressAgain(byTouch));
    test("after an act that only opened another line acts at once @PART-289", afterOneThatOpened(byTouch));
    test("a press anywhere on a line beside its name opens it, once @PART-287", besideTheName(byTouch, "Patients", "open 2"));
});
