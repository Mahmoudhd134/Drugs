import type {Page} from "@playwright/test";
import {expect, test} from "../support/fixtures.ts";
import {logOf, onlyOnce, openScene, rectOf, type GallerySettings} from "../support/gallery.ts";

const START = new Date("2026-12-23T18:00:00");
const ANSWER = 600;
/** Longer than a menu takes to come or to leave. */
const MOVES = 200;

/** Opens a scene with the clock stopped, so that every second is counted here. */
const openStopped = async (page: Page, scene: string, settings: GallerySettings = {}) => {
    await page.clock.install({time: START});
    await page.clock.pauseAt(new Date(START.getTime() + 1_000));
    await openScene(page, scene, {wait: ANSWER, ...settings});
};
type Spot = readonly [x: number, y: number];
type Way = (page: Page, spot: Spot) => Promise<void>;
const byMouse: Way = (page, spot) => page.mouse.click(...spot);
const byTouch: Way = (page, spot) => page.touchscreen.tap(...spot);
const button = (page: Page, name: string) => page.getByRole("button", {name, exact: true});
const menuOf = (page: Page, name: string) => page.locator("li", {hasText: name}).locator("[aria-haspopup=menu]");
const item = (page: Page, name: string) => page.getByRole("menuitem", {name, exact: true});
const middleOf = async (locator: ReturnType<typeof item>): Promise<Spot> => {
    const {left, right, top, bottom} = await rectOf(locator);
    return [(left + right) / 2, (top + bottom) / 2];
};
/** Opens the menu, and says where its item is once it stands still. */
const openMenu = async (page: Page, menu: ReturnType<typeof item>, name: string, press: Way) => {
    await press(page, await middleOf(menu));
    // It opens with the next drawing, which waits for the stopped clock too
    await page.clock.runFor(MOVES);
    await expect(item(page, name)).toBeVisible();
    await page.clock.runFor(MOVES);
    await page.waitForFunction(() => document.getAnimations().every(animation => animation.playState !== "running"));
    return middleOf(item(page, name));
};

/** «ألغِ الحجز» of the second line; from the answer, which this waits for, the 3 seconds count. Gives where «أدخل» of the line was. */
const cancelSecond = async (page: Page, press: Way) => {
    const place = await middleOf(button(page, "أدخل منى"));
    await press(page, await openMenu(page, menuOf(page, "منى"), "ألغِ الحجز", press));
    // Back over the line before the answer comes, as a hand does
    if (press === byMouse) await page.mouse.move(...place);
    await page.clock.runFor(ANSWER);
    return place;
};

const guardedPlace = (press: Way) => async ({page}: { page: Page }) => {
    await openStopped(page, "Guarded menus");
    const place = await cancelSecond(page, press);
    await expect(button(page, "أدخل منى"), "the line is gone").toHaveCount(0);
    expect(Math.abs((await middleOf(button(page, "أدخل سارة محمود")))[1] - place[1]), "the next line is in its place").toBeLessThan(2);
    for (const wait of [250, 1250, 1400]) {
        await page.clock.runFor(wait);
        await press(page, place);
        expect(await logOf(page), "nothing is pressed there").toEqual(["cancel منى"]);
    }
    await page.clock.runFor(100);
    await press(page, place);
    await expect.poll(() => logOf(page), {message: "at 3 seconds it acts"}).toEqual(["cancel منى", "enter سارة محمود"]);
    await page.clock.resume();
};
const freeAfterNotDone = (press: Way) => async ({page}: { page: Page }) => {
    await openStopped(page, "Guarded menus", {answer: "fail"});
    const place = await cancelSecond(page, press);
    await press(page, place);
    await expect.poll(() => logOf(page), {message: "the line's button acts at once"}).toEqual(["cancel منى", "enter منى"]);
    await page.clock.resume();
};
const twiceIn = (press: Way, gap: number): Way => async (page, spot) => {
    await press(page, spot);
    await page.clock.runFor(gap);
    await press(page, spot);
};
/** Counted from the second press, the 3 seconds of the first end `gap` ms sooner. */
const doublePress = (press: Way, twice: Way, gap = 0) => async ({page}: { page: Page }) => {
    await openStopped(page, "Menu over buttons");
    const menu = page.locator("[aria-haspopup=menu]");
    const place = await openMenu(page, menu, "اطبع", press);
    await page.keyboard.press("Escape");
    await page.clock.runFor(MOVES);
    await expect(page.getByRole("menu")).toHaveCount(0);
    expect(await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.closest("button")?.textContent ?? null, place), "a button lies under the item").toContain("موعد");

    await openMenu(page, menu, "اطبع", press);
    await twice(page, place);
    expect(await logOf(page), "one act").toEqual(["print"]);
    for (const wait of [300 - gap, 600, 2000]) {
        await page.clock.runFor(wait);
        await expect(page.getByRole("menu"), "the menu is gone").toHaveCount(0);
        await press(page, place);
        expect(await logOf(page), "nothing under it").toEqual(["print"]);
    }
    await page.clock.runFor(100);
    await press(page, place);
    await expect.poll(async () => (await logOf(page)).length, {message: "at 3 seconds what lies there acts"}).toBe(2);
    await page.clock.resume();
};

const FIRST = "علي حسن";
const ITEMS = ["تراجع", "اطبع", "أضف ملاحظة"] as const;
/**
 * Opens the first line's menu, which lies over the lines after it. Gives, for each item, a spot of it that lies over the
 * button of one of these lines, and whose button that is.
 */
const openOverLines = async (page: Page, press: Way) => {
    const lines = await page.getByRole("button", {name: /^أدخل /}).evaluateAll(all => all.map(one => {
        const {left, right, top, bottom} = one.getBoundingClientRect();
        return {name: one.getAttribute("aria-label") ?? "", left, right, top, bottom};
    }));
    await openMenu(page, page.locator("[aria-haspopup=menu]").first(), ITEMS[0], press);
    const spots: { spot: Spot; under: string }[] = [];
    for (const name of ITEMS) {
        const box = await rectOf(item(page, name));
        const over = lines.map(line => ({
            under: line.name.replace("أدخل ", ""),
            left: Math.max(box.left, line.left), right: Math.min(box.right, line.right), top: Math.max(box.top, line.top), bottom: Math.min(box.bottom, line.bottom),
        })).sort((a, b) => (b.bottom - b.top) - (a.bottom - a.top))[0];
        expect(Math.min(over.right - over.left, over.bottom - over.top), `${name} lies over a line's button`).toBeGreaterThan(8);
        expect(over.under, `${name} lies over another person's line`).not.toBe(FIRST);
        spots.push({under: over.under, spot: [(over.left + over.right) / 2, (over.top + over.bottom) / 2]});
    }
    return spots;
};
/** The second press comes `gap` ms after the first, on the same item's place or on another's. */
const secondPress = (press: Way, gap: number, second: number) => async ({page}: { page: Page }) => {
    await openStopped(page, "Menus over lines at once");
    const spots = await openOverLines(page, press);
    await press(page, spots[0].spot);
    if (gap) await page.clock.runFor(gap);
    await press(page, spots[second].spot);
    expect(await logOf(page), "the first item's act, and nothing else").toEqual([`undo ${FIRST}`]);
    for (const at of [1_000, 2_900]) {
        await page.clock.runFor(at === 1_000 ? at - gap : 1_900);
        await expect(page.getByRole("menu"), "the menu is gone").toHaveCount(0);
        for (const {spot} of spots) await press(page, spot);
        expect(await logOf(page), `${at} ms after it, nothing where the menu stood`).toEqual([`undo ${FIRST}`]);
    }
    await page.clock.runFor(100);
    await press(page, spots[second].spot);
    await expect.poll(() => logOf(page), {message: "at 3 seconds the line acts"}).toEqual([`undo ${FIRST}`, `enter ${spots[second].under}`]);
    await page.clock.resume();
};
const secondPresses = (press: Way, by: string) => {
    for (const gap of [0, 100, 200])
        for (const [second, where] of [[0, "on the same item's place"], [1, "on the next item's place"], [2, "on the last item's place"]] as const)
            test(`${by}, a second press ${gap} ms after an item, ${where}, does nothing and never reaches the line under it @PART-240`, secondPress(press, gap, second));
};
/** Presses where the menu stood, at each of these times after the last, and nothing is done; then once more, and the line acts. */
const deafWhereItStood = async (page: Page, press: Way, spot: Spot, waits: number[], under: string) => {
    for (const wait of waits) {
        await page.clock.runFor(wait);
        await press(page, spot);
        expect(await logOf(page), `${wait} ms after the last: the line under it isn't reached`).toEqual([`undo ${FIRST}`]);
    }
    await page.clock.runFor(100);
    await press(page, spot);
    await expect.poll(() => logOf(page), {message: "3 seconds after the answer the line acts"}).toEqual([`undo ${FIRST}`, `enter ${under}`]);
    await page.clock.resume();
};
/** The answer comes 100 ms after the press: from there the 3 seconds. */
const afterNotDone = (press: Way) => async ({page}: { page: Page }) => {
    await openStopped(page, "Menus over lines", {answer: "fail", wait: 100});
    const [{spot, under}] = await openOverLines(page, press);
    await press(page, spot);
    await page.clock.runFor(100);
    await deafWhereItStood(page, press, spot, [0, 450, 1_050, 1_400], under);
};
const SLOW = 4_000;
/** Longer than the 3 seconds: as long as the act runs, and from its answer 3 more. */
const afterASlowAnswer = (press: Way, answer: "ok" | "fail") => async ({page}: { page: Page }) => {
    await openStopped(page, "Menus over lines", {answer, wait: SLOW});
    const [{spot, under}] = await openOverLines(page, press);
    await press(page, spot);
    // Pressed at 100, 3100 and 3900 ms; the answer at 4000; then up to 2900 after it
    await deafWhereItStood(page, press, spot, [100, 3_000, 800, 100, 1_500, 1_400], under);
};
/** The mouse that leaves the place frees it, as after a done act. */
const afterNotDoneTheMouseLeaves = async ({page}: { page: Page }) => {
    await openStopped(page, "Menus over lines", {answer: "fail", wait: 100});
    const [{spot, under}] = await openOverLines(page, byMouse);
    await byMouse(page, spot);
    await page.clock.runFor(600);
    await page.mouse.move(...await middleOf(button(page, "أدخل نعمة")), {steps: 5});
    await page.mouse.move(...spot, {steps: 5});
    await byMouse(page, spot);
    await expect.poll(() => logOf(page)).toEqual([`undo ${FIRST}`, `enter ${under}`]);
    await page.clock.resume();
};
/** Not done, so it is tried again: the menu opens at once, and its item takes the press where the menu stood. */
const triedAgain = (press: Way) => async ({page}: { page: Page }) => {
    await openStopped(page, "Menus over lines", {answer: "fail", wait: 100});
    const [{spot}] = await openOverLines(page, press);
    await press(page, spot);
    await page.clock.runFor(100);
    await press(page, await openMenu(page, page.locator("[aria-haspopup=menu]").first(), ITEMS[0], press));
    await expect.poll(() => logOf(page), {message: "the same item acts again"}).toEqual([`undo ${FIRST}`, `undo ${FIRST}`]);
    await page.clock.resume();
};
const notDone = (press: Way, by: string) => {
    test(`${by}, after an item that isn't done the lines under the menu are deaf for 3 seconds from the answer @PART-242`, afterNotDone(press));
    test(`${by}, after an item that isn't done the menu opens again at once and its item acts @PART-242`, triedAgain(press));
    for (const [what, answer] of [["done", "ok"], ["not done", "fail"]] as const)
        test(`${by}, an answer slower than 3 seconds, ${what}: no line under the menu is reached before it nor for 3 seconds after it @PART-281`, afterASlowAnswer(press, answer));
};
const openedAgain = (press: Way) => async ({page}: { page: Page }) => {
    await openStopped(page, "Menu over buttons");
    const menu = page.locator("[aria-haspopup=menu]");
    await press(page, await openMenu(page, menu, "اطبع", press));
    await page.clock.runFor(1_000);
    await expect(page.getByRole("menu"), "the menu is gone").toHaveCount(0);
    await press(page, await openMenu(page, menu, "أضف ملاحظة", press));
    await expect.poll(() => logOf(page), {message: "the item of the menu opened again acts"}).toEqual(["print", "note"]);
    await page.clock.resume();
};

test.describe("Parts: the menu's acts @area:ux", () => {
    onlyOnce();

    secondPresses(byMouse, "by mouse");
    notDone(byMouse, "by mouse");
    test("when the mouse leaves the place where the menu stood after an item that isn't done, the line under it acts @PART-242", afterNotDoneTheMouseLeaves);
    test("by mouse, a menu opened again where it stood takes its press @PART-243", openedAgain(byMouse));

    test("when the mouse leaves the place where the menu stood and comes back, the line under it acts at once @PART-240", async ({page}) => {
        await openStopped(page, "Menus over lines at once");
        const [{spot, under}] = await openOverLines(page, byMouse);
        await byMouse(page, spot);
        await page.clock.runFor(500);
        await expect(page.getByRole("menu"), "the menu is gone").toHaveCount(0);
        await page.mouse.move(...await middleOf(button(page, "أدخل نعمة")), {steps: 5});
        await page.mouse.move(...spot, {steps: 5});
        await byMouse(page, spot);
        await expect.poll(() => logOf(page)).toEqual([`undo ${FIRST}`, `enter ${under}`]);
        await page.clock.resume();
    });

    test("by mouse the place of a line that its menu took away is deaf for 3 seconds @PART-238", guardedPlace(byMouse));
    test("by mouse an act that isn't done leaves the line beside the menu free at once @PART-238", freeAfterNotDone(byMouse));
    test("a double click on an item is one act, and nothing under it is pressed @PART-239", doublePress(byMouse, (page, spot) => page.mouse.dblclick(...spot)));
    for (const gap of [100, 200]) test(`two clicks on an item ${gap} ms apart are one act, and nothing under it is pressed @PART-239`, doublePress(byMouse, twiceIn(byMouse, gap), gap));

    test("when the mouse leaves the line's place and comes back, the next line acts at once @PART-238", async ({page}) => {
        await openStopped(page, "Guarded menus");
        const place = await cancelSecond(page, byMouse);
        await page.clock.runFor(500);
        await page.mouse.move(...await middleOf(button(page, "أدخل ياسر فؤاد")), {steps: 5});
        await page.mouse.move(...place, {steps: 5});
        await byMouse(page, place);
        await expect.poll(() => logOf(page)).toEqual(["cancel منى", "enter سارة محمود"]);
        await page.clock.resume();
    });

    for (const [name, key] of [["Enter", "Enter"], ["Space", " "]] as const) {
        test(`${name} held on an item whose act takes the line away presses nothing until it is released and pressed again @PART-230`, async ({page}) => {
            await openStopped(page, "Guarded menus at once");
            await menuOf(page, "منى").focus();
            await page.keyboard.press("Enter");
            await page.clock.runFor(MOVES);
            await expect(item(page, "ألغِ الحجز")).toBeFocused();
            // Down again without up is what a held key sends
            await page.keyboard.down(key);
            const next = button(page, "أدخل سارة محمود");
            await expect(next).toBeFocused();
            for (let i = 0; i < 6; i++) {
                await page.clock.runFor(300);
                await page.keyboard.down(key);
            }
            await page.keyboard.up(key);
            expect(await logOf(page)).toEqual(["cancel منى"]);
            await expect(next).toBeFocused();
            await page.keyboard.press(key);
            await expect.poll(() => logOf(page), {message: "released and pressed again"}).toEqual(["cancel منى", "enter سارة محمود"]);
            await page.clock.resume();
        });

        test(`${name} held on the menu's button opens it and presses no item; held on an item it acts once and doesn't open the menu again @PART-237`, async ({page}) => {
            await openStopped(page, "Menu over buttons");
            const hold = async () => {
                for (let i = 0; i < 6; i++) {
                    await page.keyboard.down(key);
                    await page.clock.runFor(300);
                }
                await page.keyboard.up(key);
                await page.clock.runFor(MOVES);
            };
            await page.locator("[aria-haspopup=menu]").focus();
            await hold();
            await expect(item(page, "اطبع"), "open").toBeFocused();
            expect(await logOf(page), "no item").toEqual([]);
            await hold();
            await expect(page.getByRole("menu"), "closed").toHaveCount(0);
            expect(await logOf(page), "one act").toEqual(["print"]);
            await page.clock.resume();
        });
    }
});

test.describe("Parts: the menu's acts by touch @area:ux", () => {
    onlyOnce("ar-phone");

    secondPresses(byTouch, "by touch");
    notDone(byTouch, "by touch");
    test("by touch, a menu opened again where it stood takes its press @PART-243", openedAgain(byTouch));

    test("by touch the place of a line that its menu took away is deaf for 3 seconds @PART-238", guardedPlace(byTouch));
    test("by touch an act that isn't done leaves the line beside the menu free at once @PART-238", freeAfterNotDone(byTouch));
    test("a double tap on an item is one act, and nothing under it is pressed @PART-239", doublePress(byTouch, async (page, spot) => {
        await byTouch(page, spot);
        await byTouch(page, spot);
    }));
    for (const gap of [100, 200]) test(`two taps on an item ${gap} ms apart are one act, and nothing under it is pressed @PART-239`, doublePress(byTouch, twiceIn(byTouch, gap), gap));
});
