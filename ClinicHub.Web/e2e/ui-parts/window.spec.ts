import type {Page} from "@playwright/test";
import {expect, test} from "../support/fixtures.ts";
import {expectInside, expectNear, expectOnTop, fromStart, logOf, onlyOnce, openExample, openScene, rectOf, settle, SIZES, UI_TEXTS} from "../support/gallery.ts";
import type {Lang} from "../support/texts.ts";

const openWindow = async (page: Page, scene: "Window" | "Tall window", lang: Lang = "ar") => {
    await openScene(page, scene, {lang});
    await page.getByRole("button", {name: "احجز لمنى", exact: true}).click();
    const dialog = page.getByRole("dialog", {name: "احجز لمنى؟"});
    await expect(dialog).toBeVisible();
    await settle(page);
    const button = (name: string) => dialog.getByRole("button", {name, exact: true});
    return {dialog, title: dialog.getByRole("heading", {name: "احجز لمنى؟"}), act: button("احجز"), leave: button(UI_TEXTS[lang].notNow), close: button(UI_TEXTS[lang].close)};
};

test.describe("Parts: the window @area:ux", () => {
    onlyOnce();

    test("Tab and Shift+Tab stay in it, and the page behind can't be reached @PART-096", async ({page}) => {
        const {dialog} = await openWindow(page, "Window");
        for (const key of ["Tab", "Shift+Tab"]) {
            const met = new Set<string>();
            // Two fields and three buttons: twice round
            for (let press = 0; press < 12; press++) {
                await page.keyboard.press(key);
                await expect.poll(() => dialog.evaluate(e => e.contains(document.activeElement)), {message: `${key} ${press + 1} stays in the window`}).toBe(true);
                met.add(await page.evaluate(() => window.gallery.nameOf(document.activeElement!)));
            }
            expect(met.size, `${key} goes through its five controls`).toBeGreaterThanOrEqual(5);
        }
        const behind = page.locator("button", {hasText: "زر في الصفحة"});
        expect(await behind.evaluate(e => e.closest("[inert],[aria-hidden=true]") !== null || document.querySelector("dialog:modal,[role=dialog][aria-modal=true]") !== null),
            "a screen reader doesn't read it").toBe(true);
        const {left, right, top, bottom} = await rectOf(behind);
        await page.mouse.click((left + right) / 2, (top + bottom) / 2);
        await expect(dialog, "a press outside closes it").toBeHidden();
        expect(await logOf(page), "and presses nothing on the page").toEqual(["closed"]);
    });

    for (const size of ["computer", "phone"] as const) {
        test(`only the body of a tall window scrolls, and the focused field is never under its title or buttons, ${size} @PART-098`, async ({page}) => {
            await page.setViewportSize(SIZES[size]);
            const {dialog, title, act, leave} = await openWindow(page, "Tall window");
            await expectInside(page, dialog, "the window");
            const fixed = () => Promise.all([dialog, title, act, leave].map(rectOf));
            const before = await fixed();
            for (let index = 1; index <= 14; index++) {
                await dialog.getByRole("textbox", {name: `سؤال ${index}`, exact: true}).waitFor();
                do await page.keyboard.press("Tab");
                while (await page.evaluate(() => !document.activeElement?.matches("input,textarea")));
                await expect(dialog.getByRole("textbox", {name: `سؤال ${index}`, exact: true}), `Tab came to field ${index}`).toBeFocused();
                expect(await page.evaluate(() => window.gallery.covered(document.activeElement!)), `field ${index}`).toBeNull();
            }
            expect(await fixed(), "the window, its title and its buttons stay").toEqual(before);
            for (const button of [act, leave]) await expectOnTop(button, "a button of the window");
            expect(await dialog.evaluate(e => [e, ...e.querySelectorAll("*")].filter(one => one.scrollTop > 0).length), "one thing scrolled").toBe(1);
            expect(await page.evaluate(() => scrollY), "the page didn't").toBe(0);
        });
    }

    test("on the phone it is a sheet from the bottom, its buttons on the screen, above the keyboard too @PART-099", async ({page}) => {
        for (const scene of ["Window", "Tall window"] as const) {
            await page.setViewportSize(SIZES.phone);
            const {dialog, act, leave} = await openWindow(page, scene);
            await dialog.getByRole("textbox").first().focus();
            for (const size of [SIZES.phone, {width: 390, height: 480}, {width: 320, height: 480}]) {
                await page.setViewportSize(size);
                await settle(page);
                await expect.poll(async () => {
                    const {left, right, bottom} = await rectOf(dialog);
                    return [left, right, bottom].map(Math.round);
                }, {message: `${scene}, ${size.width}x${size.height}: as wide as the screen, at its bottom`}).toEqual([0, size.width, size.height]);
                await expectInside(page, dialog, `${scene}, ${size.width}x${size.height}`);
                for (const button of [act, leave]) await expectOnTop(button, `${scene}, ${size.width}x${size.height}: a button`);
            }
        }
    });

    for (const [lang, size, answer, words, act, error] of [
        ["ar", {width: 390, height: 700}, "fail", "أوقف وانتظر", "أوقف دخول منى", "لم يُحفظ. حاول مرة أخرى."],
        ["en", {width: 320, height: 480}, "unknown", "Stop and wait", "Stop Mona's access", "We don't know if it was saved. Check before you repeat it."],
    ] as const)
        test(`on the phone the sentence of an act that wasn't done stands above the buttons, all of it on the screen, ${size.width} px, ${lang} @PART-199`, async ({page}) => {
            await page.setViewportSize(size);
            await openExample(page, "window", "Waits for an answer", {lang, answer, wait: 100});
            await page.getByRole("button", {name: words, exact: true}).click();
            const dialog = page.getByRole("dialog");
            await expect(dialog).toBeVisible();
            await settle(page);
            const [button, leave] = [dialog.getByRole("button", {name: act, exact: true}), dialog.getByRole("button", {name: UI_TEXTS[lang].notNow, exact: true})];
            await button.click();
            const sentence = dialog.getByRole("alert").getByText(error, {exact: true});
            await expect(sentence).toBeVisible();
            await settle(page);
            expect((await rectOf(sentence)).bottom, "above the buttons").toBeLessThanOrEqual((await rectOf(button)).top);
            for (const part of [sentence, button, leave]) await expectOnTop(part, "the sentence and the buttons");
            await expectInside(page, dialog, "the window");
            expect(await page.evaluate(() => window.gallery.layoutFaults()), "nothing is cut").toEqual([]);
            expect(await logOf(page), "the window stays").toEqual(["act"]);
        });

    for (const lang of ["ar", "en"] as Lang[]) {
        test(`the act is first at the start side, then the leaving button; the close button is at the end corner, ${lang} @PART-100`, async ({page}) => {
            await page.setViewportSize(SIZES.computer);
            const {dialog, act, leave, close} = await openWindow(page, "Window", lang);
            const [box, first, second, corner, field] = (await Promise.all([dialog, act, leave, close, dialog.getByRole("textbox").first()].map(rectOf)))
                .map(rect => ({...rect, ...fromStart(rect, lang, SIZES.computer.width)}));
            expectNear(first.start, field.start, "the act starts where the fields start", 2);
            expect(second.start, "the leaving button comes after it").toBeGreaterThanOrEqual(first.end);
            expectNear((second.top + second.bottom) / 2, (first.top + first.bottom) / 2, "beside it");
            expect(first.top, "below the fields").toBeGreaterThan(field.bottom);
            expect(box.end - corner.end, "the close button is near the end side").toBeLessThanOrEqual(32);
            expect(corner.top - box.top, "and near the top").toBeLessThanOrEqual(32);
            expect(corner.start - box.start, "not at the start side").toBeGreaterThan(box.width / 2);
        });
    }
});

const START = new Date("2026-12-23T18:00:00");
/** The window is open over the list and the clock stands: from here every second is counted. */
const openOverList = async (page: Page) => {
    await page.clock.install({time: START});
    await openScene(page, "Window over a list", {wait: 600});
    await page.getByRole("button", {name: "احجز لمنى", exact: true}).click();
    const dialog = page.getByRole("dialog", {name: "احجز لمنى؟"});
    await expect(dialog).toBeVisible();
    await settle(page);
    await page.clock.pauseAt(new Date(START.getTime() + 60_000));
    const middle = async (name: string) => {
        const {left, right, top, bottom} = await rectOf(dialog.getByRole("button", {name, exact: true}));
        return [(left + right) / 2, (top + bottom) / 2] as const;
    };
    return {dialog, middle};
};
/** What it does after it was closed by its act: the same place is deaf for 3 seconds. */
const expectDeaf = async (page: Page, press: (x: number, y: number) => Promise<void>) => {
    const {dialog, middle} = await openOverList(page);
    const place = await middle("احجز");
    await press(...place);
    await page.clock.runFor(600);
    let now = 0;
    for (const at of [300, 600, 2900]) {
        await page.clock.runFor(at - now);
        now = at;
        await expect(dialog, `${at} ms: it is closed`).toBeHidden();
        await press(...place);
        expect(await logOf(page), `pressed ${at} ms after the answer: nothing under it`).toEqual(["booked"]);
    }
    await page.clock.runFor(100);
    await press(...place);
    await expect.poll(() => logOf(page), {message: "at 3 seconds what lies there acts"}).toEqual(["booked", expect.stringMatching(/^line /)]);
    await page.clock.resume();
};

test.describe("Parts: after a window @area:ux", () => {
    onlyOnce();

    test("closed by its act, its place is deaf for 3 seconds @PART-191", async ({page}) => {
        await expectDeaf(page, (x, y) => page.mouse.click(x, y));
    });

    test("closed without its act, only a double press is kept away from what lies there @PART-191", async ({page}) => {
        const {dialog, middle} = await openOverList(page);
        const place = await middle("ليس الآن");
        await page.mouse.click(...place);
        await page.clock.runFor(300);
        await expect(dialog).toBeHidden();
        await page.mouse.click(...place);
        expect(await logOf(page), "within half a second nothing").toEqual([]);
        await page.clock.runFor(200);
        await page.mouse.click(...place);
        await expect.poll(() => logOf(page), {message: "at half a second the line acts"}).toEqual([expect.stringMatching(/^line /)]);
        await page.clock.resume();
    });
});

test.describe("Parts: after a window, by touch @area:ux", () => {
    onlyOnce("ar-phone");

    test("closed by its act, its place is deaf for 3 seconds @PART-191", async ({page}) => {
        await expectDeaf(page, (x, y) => page.touchscreen.tap(x, y));
    });
});
