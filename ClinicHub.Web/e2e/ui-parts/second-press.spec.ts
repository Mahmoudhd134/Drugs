import type {Page} from "@playwright/test";
import {expect, test} from "../support/fixtures.ts";
import {logOf, nextPress, onlyOnce, openScene, rectOf, settle, SIZES, type GallerySettings} from "../support/gallery.ts";

/*
 * The place of a pressed button is deaf to everything but that button itself: from the press on, as long as its act runs and
 * for the guard's time after it; when it only opened something, for the half second of a double press.
 */

const START = new Date("2026-12-23T18:00:00");
type Spot = readonly [x: number, y: number];
type Way = (page: Page, spot: Spot) => Promise<void>;
const byMouse: Way = (page, spot) => page.mouse.click(...spot);
const byTouch: Way = (page, spot) => page.touchscreen.tap(...spot);

/** Opens a scene with the clock stopped, so that every second is counted here. */
const openStopped = async (page: Page, scene: string, settings: GallerySettings = {}) => {
    await page.clock.install({time: START});
    await page.clock.pauseAt(new Date(START.getTime() + 1_000));
    await openScene(page, scene, settings);
};
const button = (page: Page, name: string) => page.getByRole("button", {name, exact: true});
const spotOf = async (page: Page, name: string): Promise<Spot> => {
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
/** Presses there at each of these times after the last act, and nothing is done. */
const expectDeaf = async (page: Page, press: Way, spot: Spot, times: number[], log: string[], since = 0) => {
    let now = since;
    for (const at of times) {
        await page.clock.runFor(at - now);
        now = at;
        await press(page, spot);
        expect(await logOf(page), `pressed after ${at} ms: nothing`).toEqual(log);
    }
};
const expectActs = async (page: Page, press: Way, spot: Spot, log: string[], what: string) => {
    await press(page, spot);
    await expect.poll(() => logOf(page), {message: what}).toEqual(log);
};

/** A spot of this person's button where another one's comes to lie once the page says what wasn't done: seen once before. */
const spotThatChangesHands = async (page: Page, press: Way, name: string): Promise<Spot> => {
    const own = await rectOf(button(page, name));
    const before = await page.getByRole("button", {name: /^وصل /}).evaluateAll(all => all.map(e => e.getBoundingClientRect().top));
    await press(page, await spotOf(page, "وصل نعمة"));
    await page.clock.runFor(300);
    await expect(page.getByText("لم يُسجَّل وصول نعمة.")).toBeVisible();
    await settle(page);
    const after = await page.getByRole("button", {name: /^وصل /}).evaluateAll(all => all.map(e => {
        const {top, bottom} = e.getBoundingClientRect();
        return {name: e.getAttribute("aria-label") ?? "", top, bottom};
    }));
    const shared = after.filter(one => one.name !== name).map(one => ({top: Math.max(one.top, own.top), bottom: Math.min(one.bottom, own.bottom)}))
        .sort((a, b) => (b.bottom - b.top) - (a.bottom - a.top))[0];
    expect(shared.bottom - shared.top, "the lines moved: another person's button lies over a part of it").toBeGreaterThan(6);
    await page.getByRole("button", {name: "إغلاق", exact: true}).click();
    await page.clock.runFor(4_000);
    await settle(page);
    expect(await page.getByRole("button", {name: /^وصل /}).evaluateAll(all => all.map(e => e.getBoundingClientRect().top)), "all is back in its place").toEqual(before);
    return [(own.left + own.right) / 2, (shared.top + shared.bottom) / 2];
};
const afterNotDone = (press: Way) => async ({page}: { page: Page }) => {
    await openStopped(page, "Second press", {answer: "fail", wait: 300});
    const place = await spotThatChangesHands(page, press, "وصل سارة محمود");
    await press(page, place);
    await page.clock.runFor(300);
    await expect(page.getByText("لم يُسجَّل وصول سارة محمود."), "the page says so").toBeVisible();
    const under = await nameAt(page, place);
    expect(under, "the lines moved: another person's button is there").toMatch(/^وصل (?!سارة محمود)/);
    const first = ["arrive نعمة", "arrive سارة محمود"];
    await expectDeaf(page, press, place, [0, 400, 1_500, 2_900], first);
    await page.clock.runFor(100);
    await expectActs(page, press, place, [...first, under.replace("وصل", "arrive")], "at 3 seconds it acts");
    await page.clock.resume();
};
const retry = (press: Way) => async ({page}: { page: Page }) => {
    await openStopped(page, "Second press", {answer: "fail", wait: 300});
    await press(page, await spotOf(page, "وصل سارة محمود"));
    await page.clock.runFor(300);
    await expect(page.getByText("لم يُسجَّل وصول سارة محمود.")).toBeVisible();
    await settle(page);
    await expectActs(page, press, await spotOf(page, "وصل سارة محمود"), ["arrive سارة محمود", "arrive سارة محمود"], "the button itself acts at once, wherever it is now");
    await page.clock.resume();
};

const ofTheStrip = (press: Way, answers: "done" | "opened") => async ({page}: { page: Page }) => {
    await openStopped(page, answers === "done" ? "Second press, a strip" : "Second press, a strip that opens");
    const place = await spotOf(page, "أكمل علي حسن");
    await press(page, place);
    await expect(button(page, "أكمل علي حسن"), "it is gone").toHaveCount(0);
    const under = await nameAt(page, place);
    expect(under, "the next person's stands there").toBe("أكمل منى");
    const first = ["continue علي حسن"];
    await expectDeaf(page, press, place, answers === "done" ? [0, 120, 450, 1_500, 2_900] : [0, 120, 450], first);
    await page.clock.runFor(100);
    await expectActs(page, press, place, [...first, "continue منى"], "then it acts");
    await page.clock.resume();
};

const intoThePanel = (press: Way) => async ({page}: { page: Page }) => {
    await openStopped(page, "Second press");
    // Where a button of the panel comes to lie: seen once before
    const names = ["علي حسن", "منى", "سارة محمود", "كريم عادل", "هدى سمير"];
    const places = await Promise.all(names.map(name => spotOf(page, `تفاصيل ${name}`)));
    await button(page, `تفاصيل ${names[0]}`).focus();
    await page.keyboard.press("Enter");
    await page.clock.runFor(1_000);
    const under = [];
    for (const place of places) under.push(await nameAt(page, place));
    const index = under.findIndex(name => name.startsWith("زيارة "));
    expect(index, `a button of the panel lies over a line's: ${under.join(", ")}`).toBeGreaterThanOrEqual(0);
    await page.keyboard.press("Escape");
    await page.clock.runFor(4_000);
    await expect(page.getByRole("complementary", {name: names[0]})).toHaveCount(0);
    const before = [`details ${names[0]}`, "close", `details ${names[index]}`];

    await press(page, places[index]);
    await page.clock.runFor(50);
    await expectDeaf(page, press, places[index], [50, 120, 300, 450], before, 50);
    await page.clock.runFor(100);
    await expectActs(page, press, places[index], [...before, `in the panel ${under[index].replace("زيارة ", "")}`], "after half a second the panel's button acts");
    await page.clock.resume();
};
const overTheWindow = (press: Way) => async ({page}: { page: Page }) => {
    await openStopped(page, "Second press, a window");
    const place = await spotOf(page, "تفاصيل علي حسن");
    await press(page, place);
    await page.clock.runFor(50);
    await expect(page.getByRole("dialog")).toBeVisible();
    await expectDeaf(page, press, place, [50, 120, 300, 450], ["details علي حسن"], 50);
    await expect(page.getByRole("dialog"), "the window stays").toBeVisible();
    await page.clock.resume();
};
const nextCall = (press: Way) => async ({page}: { page: Page }) => {
    await openStopped(page, "Second press, calls");
    const act = button(page, "أدخل");
    await expect(act).toBeVisible();
    await settle(page);
    const place = await spotOf(page, "أدخل");
    await press(page, place);
    expect(await nameAt(page, place), "the next call's button is there").toBe("أدخل");
    await expectDeaf(page, press, place, [0, 120, 450], ["send in علي حسن"]);
    await page.clock.runFor(100);
    await expectActs(page, press, place, ["send in علي حسن", "send in منى"], "after half a second it is the next one's");
    await page.clock.resume();
};

/** The answer takes 4 seconds, longer than the guard's own time. */
const whileItRuns = (press: Way, scene: string) => async ({page}: { page: Page }) => {
    await openStopped(page, scene, {wait: 4_000});
    const place = await spotOf(page, "وصل سارة محمود");
    await press(page, place);
    await page.clock.runFor(100);
    const under = await nameAt(page, place);
    expect(under, "another person's button is there").toMatch(/^وصل (?!سارة محمود)/);
    const first = ["arrive سارة محمود"];
    await expectDeaf(page, press, place, [100, 450, 1_500, 3_900], first, 100);
    await page.clock.runFor(100);
    // Its answer came: from here the 3 seconds
    await expectDeaf(page, press, place, [250, 1_500, 2_900], first);
    await page.clock.runFor(100);
    const then = await nameAt(page, place);
    await expectActs(page, press, place, [...first, then.replace("وصل", "arrive")], "at 3 seconds after its answer it acts");
    await page.clock.resume();
};

/** Down in the half second, up after it. */
const letGoLater = (press: Way, hold: (page: Page, spot: Spot, meanwhile: () => Promise<void>) => Promise<void>) => async ({page}: { page: Page }) => {
    await openStopped(page, "Second press, a window");
    const place = await spotOf(page, "تفاصيل علي حسن");
    await press(page, place);
    await page.clock.runFor(450);
    await expect(page.getByRole("dialog")).toBeVisible();
    await hold(page, place, () => page.clock.runFor(200));
    expect(await logOf(page), "nothing").toEqual(["details علي حسن"]);
    await expect(page.getByRole("dialog"), "the window stays").toBeVisible();
    await page.clock.resume();
};

const switchThreeTimes = (press: Way) => async ({page}: { page: Page }) => {
    await openStopped(page, "Second press");
    await press(page, await spotOf(page, "تفاصيل علي حسن"));
    await page.clock.runFor(1_000);
    await settle(page);
    const {left, right, top, bottom} = await rectOf(page.getByRole("switch", {name: "يكلَّم قبل الموعد"}));
    const log = ["details علي حسن"];
    for (const next of [true, false, true]) {
        log.push(`switch ${next}`);
        await expectActs(page, press, [(left + right) / 2, (top + bottom) / 2], log, "each press on the switch counts");
        await page.clock.runFor(150);
    }
    await page.clock.resume();
};
const afterNotNow = (press: Way) => async ({page}: { page: Page }) => {
    await openStopped(page, "Second press, a window");
    const [first, second] = [await spotOf(page, "تفاصيل علي حسن"), await spotOf(page, "وصل علي حسن")];
    await press(page, first);
    await page.clock.runFor(1_000);
    await settle(page);
    const leave = await rectOf(button(page, "ليس الآن"));
    expect(second[1] < leave.top || second[1] > leave.bottom, "the line stands elsewhere").toBe(true);
    await press(page, [(leave.left + leave.right) / 2, (leave.top + leave.bottom) / 2]);
    await page.clock.runFor(300);
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expectActs(page, press, second, ["details علي حسن", "close", "arrive علي حسن"], "the line acts");
    await page.clock.resume();
};

/** What opens each list over the buttons, and what is pressed in it. */
const LISTS = {
    "an option of a list": {scene: "List over buttons", chosen: "chosen سارة محمود", open: async (page: Page, press: Way) => {
        const {left, right, top, bottom} = await rectOf(page.getByRole("combobox"));
        await press(page, [(left + right) / 2, (top + bottom) / 2]);
        return page.getByRole("option", {name: "سارة محمود", exact: true});
    }},
    "a search's result": {scene: "Results over buttons", chosen: "chosen سارة محمود", open: async (page: Page) => {
        await page.getByLabel("المريض").focus();
        await page.keyboard.type("ر");
        return page.getByRole("option", {name: "سارة محمود", exact: true});
    }},
} as const;
const throughTheList = (press: Way, {scene, chosen, open}: (typeof LISTS)[keyof typeof LISTS]) => async ({page}: { page: Page }) => {
    await openStopped(page, scene);
    const target = await open(page, press);
    await page.clock.runFor(1_000);
    await expect(target).toBeVisible();
    await settle(page);
    const {left, right, top, bottom} = await rectOf(target);
    const place = [(left + right) / 2, (top + bottom) / 2] as const;
    await press(page, place);
    await page.clock.runFor(300);
    await expect(target, "the list is closed").toBeHidden();
    const under = await nameAt(page, place);
    expect(under, "a button lay under it").toMatch(/^موعد /);
    await expectDeaf(page, press, place, [300, 450], [chosen], 300);
    await page.clock.runFor(100);
    await expectActs(page, press, place, [chosen, `under ${under.replace("موعد ", "")}`], "at half a second it acts");
    await page.clock.resume();
};
/** On the tablet the page beside a panel lies under its shade: a press there closes it. */
const besideThePanel = (press: Way) => async ({page}: { page: Page }) => {
    await page.setViewportSize(SIZES.tablet);
    await openStopped(page, "Second press, beside a panel");
    const beside = await spotOf(page, "ملف سارة محمود");
    await button(page, "تفاصيل علي حسن").focus();
    await page.keyboard.press("Enter");
    await page.clock.runFor(1_000);
    await settle(page);
    const inPanel = await rectOf(page.getByRole("complementary", {name: "علي حسن"}));
    expect(beside[0] < inPanel.left || beside[0] > inPanel.right, "the line's button lies beside the panel").toBe(true);
    const first = ["details علي حسن", "close"];
    await press(page, beside);
    await page.clock.runFor(120);
    await expectDeaf(page, press, beside, [120, 450], first, 120);
    await page.clock.runFor(100);
    await expectActs(page, press, beside, [...first, "file سارة محمود"], "at half a second the line acts");
    await page.clock.resume();
};

/** The fields of the lines, in order, and what the first one's change is in the log. */
const FIELDS = {
    switch: {scene: "Guarded switches", all: (page: Page) => page.getByRole("switch"), becomes: "on"},
    checkbox: {scene: "Guarded checkboxes", all: (page: Page) => page.getByRole("checkbox"), becomes: "on"},
    choice: {scene: "Guarded choices", all: (page: Page) => page.getByRole("radio", {name: "نعم", exact: true}), becomes: "yes"},
} as const;
type Field = (typeof FIELDS)[keyof typeof FIELDS];
const nextPersonsField = (press: Way, {scene, all, becomes}: Field) => async ({page}: { page: Page }) => {
    await openStopped(page, scene);
    const {left, right, top, bottom} = await rectOf(all(page).first());
    const place = [(left + right) / 2, (top + bottom) / 2] as const;
    await press(page, place);
    await expect(all(page), "the line is gone").toHaveCount(4);
    await settle(page);
    const next = await rectOf(all(page).first());
    expect(Math.abs(next.top - top), "the next person's field is in its place").toBeLessThan(2);
    const first = [`علي حسن: ${becomes}`];
    await expectDeaf(page, press, place, [0, 450, 1_500, 2_900], first);
    await page.clock.runFor(100);
    await expectActs(page, press, place, [...first, `منى: ${becomes}`], "at 3 seconds it changes");
    await page.clock.resume();
};
const sameField = (press: Way) => async ({page}: { page: Page }) => {
    await openStopped(page, "Guarded switches that stay");
    const {left, right, top, bottom} = await rectOf(page.getByRole("switch").first());
    const log: string[] = [];
    for (const state of ["on", "off", "on"]) {
        log.push(`علي حسن: ${state}`);
        await expectActs(page, press, [(left + right) / 2, (top + bottom) / 2], log, "the field itself takes its next press at once");
        await page.clock.runFor(150);
    }
    await page.clock.resume();
};

/** An option that lies over the next persons' fields: once its line is gone, one of them is under the finger. */
const optionOverFields = (press: Way) => async ({page}: { page: Page }) => {
    await openStopped(page, "Guarded lists");
    const fields = page.getByRole("combobox");
    const {left, right, top, bottom} = await rectOf(fields.first());
    await press(page, [(left + right) / 2, (top + bottom) / 2]);
    await page.clock.runFor(1_000);
    const options = page.getByRole("option");
    await expect(options).toHaveCount(5);
    await settle(page);
    const rects = (of: ReturnType<typeof page.getByRole>) => of.evaluateAll(all => all.map(e => {
        const box = e.getBoundingClientRect();
        return {top: box.top, bottom: box.bottom};
    }));
    // Each line takes the place of the one before, so the fields that are left stand where fields stand now
    const standing = (await rects(fields)).slice(0, 4);
    const [index, spotY, height] = (await rects(options)).flatMap((option, at) => standing.map(field => {
        const [from, to] = [Math.max(option.top, field.top), Math.min(option.bottom, field.bottom)];
        return [at, (from + to) / 2, to - from] as const;
    })).sort((a, b) => b[2] - a[2])[0];
    expect(height, "an option lies over another person's field").toBeGreaterThan(6);
    const place = [(left + right) / 2, spotY] as const;
    await press(page, place);
    await page.clock.runFor(300);
    await expect(fields, "the line is gone").toHaveCount(4);
    await expect(page.getByRole("listbox")).toHaveCount(0);
    expect(await logOf(page)).toEqual([`علي حسن: ${index + 1}`]);
    for (const wait of [0, 150, 1_050, 1_400]) {
        await page.clock.runFor(wait);
        await press(page, place);
        await page.clock.runFor(1);
        await expect(page.getByRole("listbox"), "no other person's list opens").toHaveCount(0);
    }
    await page.clock.runFor(100);
    await press(page, place);
    await page.clock.runFor(300);
    await expect(page.getByRole("listbox"), "after 3 seconds it opens").toBeVisible();
    await page.clock.resume();
};

/** The button stays and its patient changes: a second press is as wrong as on another button. */
const NEXT = "Next patient";
type PressAgain = (page: Page, spot: Spot) => Promise<void>;
const byEnter: PressAgain = page => page.keyboard.press("Enter");
const nextPatient = (press: PressAgain, answer: GallerySettings["answer"]) => async ({page}: { page: Page }) => {
    await openStopped(page, NEXT, {answer, wait: 300});
    const first = page.getByRole("button", {name: /^أدخل /});
    if (press === byEnter) await first.focus();
    const {left, right, top, bottom} = await rectOf(first);
    const place = [(left + right) / 2, (top + bottom) / 2] as const;
    await press(page, place);
    await page.clock.runFor(300);
    await expect(button(page, "أدخل منى"), "it is the next one's turn").toBeVisible();
    for (const wait of [0, 120, 330]) {
        await page.clock.runFor(wait);
        await press(page, place);
        expect(await logOf(page), "within half a second of the answer nothing").toEqual(["send in علي حسن"]);
    }
    await page.clock.runFor(100);
    await press(page, place);
    await expect.poll(() => logOf(page), {message: "after it the next one's"}).toEqual(["send in علي حسن", "send in منى"]);
    await page.clock.resume();
};
const samePatient = (press: PressAgain, scene: string, answer: GallerySettings["answer"]) => async ({page}: { page: Page }) => {
    await openStopped(page, scene, {answer, wait: 300});
    if (press === byEnter) await button(page, "أدخل علي حسن").focus();
    const place = await spotOf(page, "أدخل علي حسن");
    await press(page, place);
    await page.clock.runFor(300);
    await expect(button(page, "أدخل علي حسن")).not.toHaveAttribute("aria-busy", "true");
    await press(page, place);
    await expect.poll(() => logOf(page), {message: "it acts at once"}).toEqual(["send in علي حسن", "send in علي حسن"]);
    await page.clock.resume();
};
const sameButton = (press: PressAgain, by: string) => {
    for (const [what, answer] of [["done", "ok"], ["unknown", "unknown"]] as const)
        test(`${by}, a button that stays while its patient changes does nothing for half a second after ${what} @PART-280`, nextPatient(press, answer));
    test(`${by}, a button that stays acts again at once after an act that wasn't done @PART-280`, samePatient(press, NEXT, "fail"));
    test(`${by}, a button that stays acts again at once after one that only opened something @PART-280`, samePatient(press, "Next patient, only opens", "ok"));
};

/** «سجّل الوصول» of the third line's menu wasn't done, the page says so above the lines, and they move down. */
const notDoneInAMenu = async (page: Page, press: Way) => {
    await openStopped(page, "Second press, menus", {answer: "fail", wait: 300});
    const own = page.locator("li", {hasText: "سارة محمود"}).locator("[aria-haspopup=menu]");
    const middleOf = async (of: typeof own): Promise<Spot> => {
        await settle(page);
        const {left, right, top, bottom} = await rectOf(of);
        return [(left + right) / 2, (top + bottom) / 2];
    };
    await press(page, await middleOf(own));
    await page.clock.runFor(1_000);
    const item = page.getByRole("menuitem", {name: "سجّل الوصول", exact: true});
    await expect(item).toBeVisible();
    const menu = await rectOf(page.getByRole("menu"));
    const place = await middleOf(item);
    await press(page, place);
    await page.clock.runFor(300);
    await expect(page.getByText("لم يُسجَّل وصول سارة محمود."), "the page says so").toBeVisible();
    await expect(page.getByRole("menu")).toHaveCount(0);
    return {place, menu, item, ownMenu: await middleOf(own)};
};
const ownMenuAgain = (press: Way) => async ({page}: { page: Page }) => {
    const {menu, item, ownMenu: [x, y]} = await notDoneInAMenu(page, press);
    expect(x > menu.left && x < menu.right && y > menu.top && y < menu.bottom, "the patient's own «⋯» came where the menu stood").toBe(true);
    // 400 ms after the press on the item: still the second of a double press
    await page.clock.runFor(100);
    await press(page, [x, y]);
    await page.clock.runFor(1);
    await expect(page.getByRole("menu"), "a double press opens nothing").toHaveCount(0);
    await page.clock.runFor(600);
    await press(page, [x, y]);
    await page.clock.runFor(1_000);
    await expect(item, "it opens").toBeVisible();
    await settle(page);
    const {left, right, top, bottom} = await rectOf(item);
    await expectActs(page, press, [(left + right) / 2, (top + bottom) / 2], ["arrive سارة محمود", "arrive سارة محمود"], "and its item is tried again");
    await page.clock.resume();
};
const whereTheItemWas = (press: Way) => async ({page}: { page: Page }) => {
    const {place} = await notDoneInAMenu(page, press);
    const under = await nameAt(page, place);
    expect(under, "another button lies there now").not.toBe("");
    for (const wait of [0, 450, 1_050, 1_400]) {
        await page.clock.runFor(wait);
        await press(page, place);
        await page.clock.runFor(1);
        expect(await logOf(page), "no button is reached").toEqual(["arrive سارة محمود"]);
        await expect(page.getByRole("menu"), "nobody's menu opens").toHaveCount(0);
    }
    await page.clock.resume();
};

/** A press with a down and an up of its own, and what happens between them. */
type Held = (page: Page, spot: Spot, meanwhile: () => Promise<void>) => Promise<void>;
const mouseHeld: Held = async (page, spot, meanwhile) => {
    await page.mouse.move(...spot);
    await page.mouse.down();
    await meanwhile();
    await page.mouse.up();
};
const fingerHeld: Held = async (page, [x, y], meanwhile) => {
    // Playwright's tap has no down and up of its own
    const browser = await page.context().newCDPSession(page);
    await browser.send("Input.dispatchTouchEvent", {type: "touchStart", touchPoints: [{x, y}]});
    await meanwhile();
    await browser.send("Input.dispatchTouchEvent", {type: "touchEnd", touchPoints: []});
};
const spaceHeld: Held = async (page, _, meanwhile) => {
    await page.keyboard.down(" ");
    await meanwhile();
    await page.keyboard.up(" ");
};
const bySpace: PressAgain = page => page.keyboard.press(" ");
/**
 * The button stays and its patient changes with the answer at 300 ms. A press that began for the patient of before, or within half
 * a second of the answer, is let go when nothing is deaf any more, also not in a guard.
 */
const letGoOnTheSame = (press: PressAgain, held: Held, scene: string, answer: GallerySettings["answer"], downAt: number) => async ({page}: { page: Page }) => {
    await openStopped(page, scene, {answer, wait: 300});
    const place = await spotOf(page, "أدخل علي حسن");
    if (press === bySpace) await button(page, "أدخل علي حسن").focus();
    await press(page, place);
    await page.clock.runFor(downAt);
    await held(page, place, async () => {
        await page.clock.runFor(Math.max(0, 300 - downAt));
        await expect(button(page, "أدخل منى"), "it is the next one's turn").toBeVisible();
        await page.clock.runFor(downAt < 300 ? 3_200 : 900);
    });
    await page.clock.runFor(1);
    expect(await logOf(page), "nothing of the next patient").toEqual(["send in علي حسن"]);
    await page.clock.runFor(3_000);
    await press(page, place);
    await expect.poll(() => logOf(page), {message: "pressed anew it acts"}).toEqual(["send in علي حسن", "send in منى"]);
    await page.clock.resume();
};
/** Nothing was done, or something only opened: the patient is the same, so the late press is meant. */
const letGoLateAgain = (press: PressAgain, held: Held, scene: string, answer: GallerySettings["answer"]) => async ({page}: { page: Page }) => {
    await openStopped(page, scene, {answer, wait: 300});
    const place = await spotOf(page, "أدخل علي حسن");
    if (press === bySpace) await button(page, "أدخل علي حسن").focus();
    await press(page, place);
    await page.clock.runFor(200);
    await held(page, place, () => page.clock.runFor(1_000));
    await expect.poll(() => logOf(page), {message: "it counts"}).toEqual(["send in علي حسن", "send in علي حسن"]);
    await page.clock.resume();
};
const staysAndLetGoLate = (press: PressAgain, held: Held, by: string) => {
    for (const [what, answer] of [["done", "ok"], ["unknown", "unknown"]] as const)
        for (const [when, downAt] of [["before the answer", 200], ["200 ms after the answer", 500]] as const)
            test(`${by}, a button that stays while its patient changes doesn't count a press that began ${when} and is let go late, ${what} @PART-285`, letGoOnTheSame(press, held, NEXT, answer, downAt));
    test(`${by}, in a guard too, a press that began before the answer and is let go late doesn't count @PART-285`, letGoOnTheSame(press, held, "Next patient, in a guard", "ok", 200));
    test(`${by}, after an act that wasn't done a press let go late counts @PART-285`, letGoLateAgain(press, held, NEXT, "fail"));
    test(`${by}, after one that only opened something a press let go late counts @PART-285`, letGoLateAgain(press, held, "Next patient, only opens", "ok"));
};
const LATE = {
    "the return strip, done": {scene: "Second press, a strip that answers later", own: "أكمل علي حسن", next: "أكمل منى", first: "continue علي حسن", then: "continue منى", held: 3_600},
    "the return strip, opened": {scene: "Second press, a strip that opens later", own: "أكمل علي حسن", next: "أكمل منى", first: "continue علي حسن", then: "continue منى", held: 700},
    "the call, opened": {scene: "Second press, calls that open later", own: "أدخل", next: "أدخل", first: "send in علي حسن", then: "send in منى", held: 700},
} as const;
/** The second press goes down 200 ms after the first, the answer comes at 300 ms, and it is let go when nothing is deaf any more. */
const letGoOnTheNext = (press: Way, held: Held, {scene, own, next, first, then, held: time}: (typeof LATE)[keyof typeof LATE], placeOf = spotOf) => async ({page}: { page: Page }) => {
    await openStopped(page, scene, {wait: 300});
    await expect(page.getByText("علي حسن").first()).toBeVisible();
    const place = await placeOf(page, own);
    await press(page, place);
    await page.clock.runFor(200);
    await held(page, place, async () => {
        await page.clock.runFor(100);
        await expect.poll(() => nameAt(page, place), {message: "the next person's stands there"}).toBe(next);
        await page.clock.runFor(time);
    });
    await page.clock.runFor(1);
    expect(await logOf(page), "nothing of the next person").toEqual([first]);
    await page.clock.runFor(100);
    await expectActs(page, press, place, [first, then], "pressed anew it acts");
    await page.clock.resume();
};
const lateButMeant = (held: Held) => async ({page}: { page: Page }) => {
    await openStopped(page, "Second press, a strip");
    await held(page, await spotOf(page, "أكمل علي حسن"), () => page.clock.runFor(1_500));
    await expect.poll(() => logOf(page), {message: "it counts, once"}).toEqual(["continue علي حسن"]);
    await page.clock.resume();
};
/** With the button down, to the middle of it, and let go there once a hand could have come so far. */
const slideTo = async (page: Page, item: ReturnType<Page["getByRole"]>) => {
    await expect(item).toBeVisible();
    await settle(page);
    const {left, right, top, bottom} = await rectOf(item);
    await page.mouse.move((left + right) / 2, (top + bottom) / 2, {steps: 8});
    await nextPress(page);
    await page.mouse.up();
};
const letGoLate = (press: Way, held: Held, by: string) => {
    for (const [what, late] of Object.entries(LATE))
        test(`${by}, a press that went down before the answer and is let go on the next person's button does nothing: ${what} @PART-284`, letGoOnTheNext(press, held, late));
    test(`${by}, a press that is let go late on the same button counts @PART-284`, lateButMeant(held));
};

const presses = (press: Way, by: string) => {
    test(`${by}, after an item that wasn't done the patient's own menu opens again where the first one stood @PART-282`, ownMenuAgain(press));
    test(`${by}, after an item that wasn't done and whose result moves the lines, its place reaches nothing @PART-282`, whereTheItemWas(press));
    sameButton(press, by);
    test(`${by}, a second press on an option of a guarded line that goes opens no other person's list @PART-279`, optionOverFields(press));
    for (const [what, field] of Object.entries(FIELDS)) test(`${by}, a second press on a ${what} of a guarded line that goes doesn't change the next person's @PART-279`, nextPersonsField(press, field));
    test(`${by}, a switch of a guarded line that stays takes its own next press at once @PART-279`, sameField(press));
    for (const [what, list] of Object.entries(LISTS)) test(`${by}, a second press on ${what} doesn't reach what lay under it @PART-278`, throughTheList(press, list));
    test(`${by}, a second press beside an open panel closes it and reaches no line @PART-278`, besideThePanel(press));
    test(`${by}, a switch pressed three times turns three times @PART-277`, switchThreeTimes(press));
    test(`${by}, after «ليس الآن» a line elsewhere acts at once @PART-277`, afterNotNow(press));
    test(`${by}, an act that wasn't done and whose result moves the lines: the place doesn't reach the person who is there now @PART-271`, afterNotDone(press));
    test(`${by}, after an act that wasn't done its own button acts again at once @PART-271`, retry(press));
    test(`${by}, a second press on the return strip doesn't go on to the next person @PART-272`, ofTheStrip(press, "done"));
    test(`${by}, a second press on the return strip whose act only opens something doesn't either @PART-272`, ofTheStrip(press, "opened"));
    test(`${by}, a second press doesn't land in the panel that opened @PART-273`, intoThePanel(press));
    test(`${by}, a second press doesn't close the window that opened @PART-273`, overTheWindow(press));
    test(`${by}, a second press on a call whose act only opens the page doesn't answer the next call @PART-273`, nextCall(press));
    for (const [scene, what] of [["Second press, the line goes at once", "the line goes at the press"], ["Second press, a line comes above", "a line comes above meanwhile"]] as const)
        test(`${by}, as long as an act runs its place is deaf, when ${what} @PART-274`, whileItRuns(press, scene));
};

test.describe("Parts: a second press never reaches another person @area:ux", () => {
    onlyOnce();
    test.beforeEach(({page}) => page.setViewportSize(SIZES.phone));

    presses(byMouse, "by mouse");
    test("by mouse, a press that began in the half second and is let go after it does nothing @PART-276", letGoLater(byMouse, mouseHeld));
    letGoLate(byMouse, mouseHeld, "by mouse");
    staysAndLetGoLate(byMouse, mouseHeld, "by mouse");
    staysAndLetGoLate(bySpace, spaceHeld, "by Space");

    test("the mouse held down on a menu's button and let go on an item chooses that @PART-284", async ({page}) => {
        await openScene(page, "Second press, menus");
        const own = await rectOf(page.locator("li", {hasText: "منى"}).locator("[aria-haspopup=menu]"));
        await page.mouse.move((own.left + own.right) / 2, (own.top + own.bottom) / 2);
        await page.mouse.down();
        await slideTo(page, page.getByRole("menuitem", {name: "اطبع", exact: true}));
        await expect.poll(() => logOf(page)).toEqual(["print منى"]);
    });

    test("the mouse held down on a list's button and let go on an option chooses that @PART-284", async ({page}) => {
        await openScene(page, "List over buttons");
        const own = await rectOf(page.getByRole("combobox"));
        await page.mouse.move((own.left + own.right) / 2, (own.top + own.bottom) / 2);
        await page.mouse.down();
        await slideTo(page, page.getByRole("option", {name: "سارة محمود", exact: true}));
        await expect.poll(() => logOf(page)).toEqual(["chosen سارة محمود"]);
    });

    sameButton(byEnter, "by Enter");

    test("by Space, a switch of a guarded line that goes leaves the next person's alone for a second @PART-279", async ({page}) => {
        await openStopped(page, "Guarded switches");
        await page.getByRole("switch").first().focus();
        await page.keyboard.press(" ");
        await expect(page.getByRole("switch"), "the line is gone").toHaveCount(4);
        await page.getByRole("switch").first().focus();
        for (const wait of [100, 800]) {
            await page.clock.runFor(wait);
            await page.keyboard.press(" ");
            expect(await logOf(page), "nothing").toEqual(["علي حسن: on"]);
        }
        await page.clock.runFor(100);
        await page.keyboard.press(" ");
        await expect.poll(() => logOf(page), {message: "at a second it changes"}).toEqual(["علي حسن: on", "منى: on"]);
        await page.clock.resume();
    });

    for (const [name, key] of [["Enter", "Enter"], ["Space", " "]] as const) {
        test(`${name} pressed twice on the return strip is one act @PART-272`, async ({page}) => {
            await openStopped(page, "Second press, a strip");
            await button(page, "أكمل علي حسن").focus();
            await page.keyboard.press(key);
            await page.clock.runFor(120);
            await page.keyboard.press(key);
            expect(await logOf(page)).toEqual(["continue علي حسن"]);
            await page.clock.resume();
        });

        test(`${name} held on a switch turns it once; released and pressed again, once more @PART-275`, async ({page}) => {
            await openStopped(page, "Second press");
            const open = button(page, "تفاصيل علي حسن");
            await open.focus();
            await page.keyboard.press("Enter");
            await page.clock.runFor(2_000);
            const theSwitch = page.getByRole("switch", {name: "يكلَّم قبل الموعد"});
            await theSwitch.focus();
            // Down again without up is what a held key sends
            for (let i = 0; i < 8; i++) {
                await page.keyboard.down(key);
                await page.clock.runFor(40);
            }
            await page.keyboard.up(key);
            await expect.poll(() => logOf(page)).toEqual(["details علي حسن", "switch true"]);
            await expect(theSwitch).toBeChecked();
            await page.keyboard.press(key);
            await expect.poll(() => logOf(page), {message: "released and pressed again"}).toEqual(["details علي حسن", "switch true", "switch false"]);
            await page.clock.resume();
        });

        test(`${name} held on a button that opens a panel doesn't turn the switch that has the focus there @PART-275`, async ({page}) => {
            await openStopped(page, "Second press");
            await button(page, "تفاصيل علي حسن").focus();
            for (let i = 0; i < 12; i++) {
                await page.keyboard.down(key);
                await page.clock.runFor(100);
            }
            await page.keyboard.up(key);
            await page.clock.runFor(1_000);
            // Space opens it only when it is released
            await expect(page.getByRole("switch", {name: "يكلَّم قبل الموعد"})).toBeFocused();
            expect(await logOf(page)).toEqual(["details علي حسن"]);
            await page.clock.resume();
        });
    }

    test("Space pressed in the second in which keys are deaf and released after it presses nothing @PART-230", async ({page}) => {
        await openStopped(page, "Guarded menus at once");
        await page.locator("li", {hasText: "منى"}).locator("[aria-haspopup=menu]").focus();
        await page.keyboard.press("Enter");
        await page.clock.runFor(200);
        await expect(page.getByRole("menuitem", {name: "ألغِ الحجز", exact: true})).toBeFocused();
        await page.keyboard.press("Enter");
        const next = button(page, "أدخل سارة محمود");
        await expect(next, "the next line's button has the focus").toBeFocused();
        await page.clock.runFor(900);
        await page.keyboard.down(" ");
        await page.clock.runFor(300);
        await page.keyboard.up(" ");
        expect(await logOf(page), "nothing").toEqual(["cancel منى"]);
        await page.keyboard.press(" ");
        await expect.poll(() => logOf(page), {message: "pressed anew it acts"}).toEqual(["cancel منى", "enter سارة محمود"]);
        await page.clock.resume();
    });
});

test.describe("Parts: a second press never reaches another person, by touch @area:ux", () => {
    onlyOnce("ar-phone");
    presses(byTouch, "by touch");
    test("by touch, a press that began in the half second and is let go after it does nothing @PART-276", letGoLater(byTouch, fingerHeld));
    letGoLate(byTouch, fingerHeld, "by touch");
    staysAndLetGoLate(byTouch, fingerHeld, "by touch");

    for (const what of ["the return strip, opened", "the call, opened"] as const)
        test(`by touch on a wide screen, a press let go on the next person's button does nothing: ${what} @PART-284`, async ({page}) => {
            await page.setViewportSize({width: 1280, height: 800});
            // Side by side in the strip, the next one's button comes to lie further to the start, since that name is shorter
            const nearItsStart = async (at: Page, name: string): Promise<Spot> => {
                const {right, top, bottom} = await rectOf(button(at, name));
                return [right - 8, (top + bottom) / 2];
            };
            await letGoOnTheNext(byTouch, fingerHeld, LATE[what], nearItsStart)({page});
        });
});
