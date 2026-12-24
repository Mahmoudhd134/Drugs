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
const doublePress = (press: Way, twice: Way) => async ({page}: { page: Page }) => {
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
    for (const wait of [300, 600]) {
        await page.clock.runFor(wait);
        await expect(page.getByRole("menu"), "the menu is gone").toHaveCount(0);
        await press(page, place);
        expect(await logOf(page), "nothing under it").toEqual(["print"]);
    }
    await page.clock.runFor(100);
    await press(page, place);
    await expect.poll(async () => (await logOf(page)).length, {message: "at 1 second what lies there acts"}).toBe(2);
    await page.clock.resume();
};

test.describe("Parts: the menu's acts @area:ux", () => {
    onlyOnce();

    test("by mouse the place of a line that its menu took away is deaf for 3 seconds @PART-238", guardedPlace(byMouse));
    test("by mouse an act that isn't done leaves the line free at once @PART-238", freeAfterNotDone(byMouse));
    test("a double click on an item is one act, and nothing under it is pressed @PART-239", doublePress(byMouse, (page, spot) => page.mouse.dblclick(...spot)));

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

    test("by touch the place of a line that its menu took away is deaf for 3 seconds @PART-238", guardedPlace(byTouch));
    test("by touch an act that isn't done leaves the line free at once @PART-238", freeAfterNotDone(byTouch));
    test("a double tap on an item is one act, and nothing under it is pressed @PART-239", doublePress(byTouch, async (page, spot) => {
        await byTouch(page, spot);
        await byTouch(page, spot);
    }));
});
