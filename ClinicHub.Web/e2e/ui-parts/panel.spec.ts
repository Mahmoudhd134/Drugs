import type {Page} from "@playwright/test";
import {expect, test} from "../support/fixtures.ts";
import {expectInside, expectNear, expectOnTop, focusWalk, fromStart, logOf, nextPress, onlyOnce, openExample, openScene, rectOf, settle, SIZES, tell, UI_TEXTS} from "../support/gallery.ts";
import type {Lang} from "../support/texts.ts";

const panelOf = (page: Page) => page.getByRole("complementary", {name: "علي حسن"});
const save = (page: Page) => panelOf(page).getByRole("button", {name: "احفظ التعديل"});
const scrolled = (page: Page) => page.evaluate(() => scrollY);

test.describe("Parts: the panel @area:ux", () => {
    onlyOnce();

    for (const lang of ["ar", "en"] as Lang[]) {
        test(`on the computer it stands at the end side, and the page beside it goes on working, ${lang} @PART-111`, async ({page}) => {
            const {width, height} = SIZES.computer;
            await page.setViewportSize({width, height});
            await openScene(page, "Page with a panel", {lang});
            await settle(page);
            const panel = await rectOf(panelOf(page));
            const place = fromStart(panel, lang, width);
            expectNear(panel.width, 384, "its width");
            expectNear(place.end, width, "at the end side");
            expectNear(panel.top, (await rectOf(page.getByRole("banner"))).bottom, "under the bar");
            expectNear(panel.bottom, height, "down to the bottom");
            const opener = page.getByRole("main").getByRole("button", {name: "حجز جديد"});
            expect(fromStart(await rectOf(opener), lang, width).end, "the page ends where it starts").toBeLessThanOrEqual(place.start + 1);
            await expectOnTop(opener, "nothing lies over the page: its button");
            await opener.click();
            await expect.poll(() => logOf(page), {message: "a button of the page is pressed"}).toEqual(["new"]);
            await expect(panelOf(page), "the panel stays").toBeVisible();
            await page.mouse.wheel(0, 200);
            await expect.poll(() => scrolled(page), {message: "the page scrolls"}).toBeGreaterThan(0);
            expect(await rectOf(panelOf(page)), "the panel stays in its place").toEqual(panel);
        });

        test(`on a tablet it lies over the page's end side; on the phone it fills everything under the bar, ${lang} @PART-112`, async ({page}) => {
            await page.setViewportSize(SIZES.tablet);
            await openScene(page, "Page", {lang});
            const main = await rectOf(page.getByRole("main"));
            await tell(page, {panel: "fields"});
            await expect(panelOf(page)).toBeVisible();
            await settle(page);
            const over = fromStart(await rectOf(panelOf(page)), lang, SIZES.tablet.width);
            expectNear(over.end, SIZES.tablet.width, "tablet: at the end side");
            expect(over.start, "tablet: part of the page shows beside it").toBeGreaterThan(100);
            expectNear((await rectOf(page.getByRole("main"))).width, main.width, "tablet: the page doesn't narrow");

            await page.setViewportSize(SIZES.phone);
            await settle(page);
            await expect.poll(async () => {
                const {left, right, top, bottom} = await rectOf(panelOf(page));
                return [left, right, top - (await rectOf(page.getByRole("banner"))).bottom, bottom].map(Math.round);
            }, {message: "phone: from the bar to the bottom, side to side"}).toEqual([0, 390, 0, 700]);
            const {back, close} = UI_TEXTS[lang];
            await expectOnTop(panelOf(page).getByRole("button", {name: back, exact: true}), "phone: the back button");
            await expect(panelOf(page).getByRole("button", {name: close, exact: true}), "phone: in place of the close button").toBeHidden();
        });
    }

    test("on a tablet the page behind it can't be reached, and a press on it closes the panel and does nothing else @PART-118", async ({page}) => {
        await page.setViewportSize(SIZES.tablet);
        await openScene(page, "Page");
        // At the start side, where the panel leaves the page to be seen
        await tell(page, {menu: true, finds: true});
        await expect(page.getByRole("combobox", {name: "ابحث في القائمة"})).toBeVisible();
        const behind = page.locator("main [aria-haspopup=menu]");
        const {left, right, top, bottom} = await rectOf(behind);
        await tell(page, {panel: "fields"});
        await expect(panelOf(page)).toBeVisible();
        await settle(page);
        const read = () => page.evaluate(() => window.gallery.all("main button, main input, main h1")
            .filter(e => window.gallery.visible(e) && !e.closest("[inert],[aria-hidden=true],aside,[role=complementary]")).map(window.gallery.nameOf));
        await expect.poll(read, {message: "a screen reader reads nothing of the page"}).toEqual([]);
        await panelOf(page).getByRole("textbox").first().focus();
        for (const key of ["Tab", "Shift+Tab"]) {
            // 14 fields and two buttons: more than once round
            for (let press = 1; press <= 20; press++) {
                await page.keyboard.press(key);
                expect(await page.evaluate(() => document.activeElement!.closest("main") === null), `${key} ${press} doesn't come to the page`).toBe(true);
            }
        }
        expect(left, "the press isn't on the panel").toBeGreaterThan((await rectOf(panelOf(page))).right);
        await page.mouse.click((left + right) / 2, (top + bottom) / 2);
        await expect(panelOf(page), "a press on the page closes the panel").toBeHidden();
        await settle(page);
        await expect(page.getByRole("menu"), "and does nothing else").toBeHidden();
        await nextPress(page);
        await behind.click();
        await expect(page.getByRole("menu"), "then the page works again").toBeVisible();
        await page.keyboard.press("Escape");
        await expect(page.getByRole("menu")).toBeHidden();
    });

    for (const [width, height] of [[390, 700], [900, 1100], [1366, 650]] as const)
        test(`a panel that a page puts in itself is on the screen and works, ${width} px, and leaves with the page @PART-182`, async ({page}) => {
            await page.setViewportSize({width, height});
            await openExample(page, "page", "Whole page");
            await page.getByRole("button", {name: "منى سعيد", exact: true}).click();
            const panel = page.getByRole("complementary", {name: "منى سعيد"});
            await expect(panel).toBeVisible();
            await settle(page);
            expect(await panel.evaluate(e => e.contains(document.activeElement)), "the focus is in it").toBe(true);
            const stop = panel.getByRole("button", {name: "أوقف دخول منى سعيد", exact: true});
            await expectOnTop(stop, "its button");
            await stop.click();
            await expect.poll(() => logOf(page)).toEqual(["stop منى سعيد"]);
            await expect(panel, "it closes with its act").toBeHidden();

            await page.getByRole("button", {name: "كريم فؤاد", exact: true}).click();
            await expect(page.getByRole("complementary", {name: "كريم فؤاد"})).toBeVisible();
            if (width < 1100) return;
            await expect(page.getByRole("button", {name: "أضف موظفًا", exact: true})).toBeVisible();
            await page.getByRole("link", {name: "صفحة أخرى", exact: true}).first().click();
            await expect(page.getByRole("heading", {level: 1, name: "صفحة أخرى"})).toBeVisible();
            await expect(page.getByRole("complementary")).toHaveCount(0);
            await expect(page.getByRole("button", {name: "أضف موظفًا", exact: true})).toHaveCount(0);
        });

    for (const [size, width] of [["computer", 1366], ["phone", 390]] as const)
        test(`a long form with two wrong fields, ${width} px: the act brings the first one with its error clear of the title and the buttons @PART-190`, async ({page}) => {
            await page.setViewportSize(SIZES[size]);
            await openScene(page, "Long form with wrong fields");
            const wrong = page.getByRole("textbox", {name: "سؤال 3", exact: true});
            await page.getByRole("textbox", {name: "سؤال 14", exact: true}).click();
            await settle(page);
            await page.getByRole("button", {name: "احفظ المريض", exact: true}).click();
            await expect(wrong).toBeFocused();
            await settle(page);
            await expectOnTop(wrong, "the field");
            await expectOnTop(page.getByText("راجع سؤال 3.", {exact: true}), "its error");
        });

    test("another person's panel starts at its top, and the page stays where it was @PART-183", async ({page}) => {
        await page.setViewportSize(SIZES.computer);
        await openScene(page, "Page whose panel follows the line");
        const open = page.getByRole("button", {name: /^افتح /});
        await open.nth(0).click();
        await settle(page);
        const last = page.getByRole("textbox", {name: "سؤال 14", exact: true});
        await last.scrollIntoViewIfNeeded();
        await settle(page);
        const pageAt = await page.evaluate(() => scrollY);
        await open.nth(2).click();
        await settle(page);
        const first = page.getByRole("textbox", {name: "سؤال 1", exact: true});
        await expect(first).toBeFocused();
        await expectOnTop(first, "the first field");
        await expectOnTop(page.getByRole("complementary").getByRole("heading").first(), "the new name");
        expect(await page.evaluate(() => scrollY)).toBe(pageAt);
    });

    test("with no internet its sentence stands at the top of a panel that fills the phone; beside a panel the page's own shows @PART-201", async ({page}) => {
        const sentence = page.getByText("لا يوجد إنترنت. ما تضغطه الآن لا يُسجَّل.", {exact: true}).filter({visible: true});
        for (const size of ["phone", "tablet", "computer"] as const) {
            await page.setViewportSize(SIZES[size]);
            await openScene(page, "Page with a panel");
            await tell(page, {offline: true});
            await settle(page);
            await expect(sentence, `${size}: once on the screen`).toHaveCount(1);
            // On the tablet the panel may lie over the end of the strip
            if (size !== "tablet") await expectOnTop(sentence, `${size}: the sentence`);
            expect(await sentence.evaluate(e => e.closest("aside,[role=complementary]") !== null), `${size}: in the panel`).toBe(size === "phone");
            if (size !== "phone") continue;
            const [strip, title, bar] = [await rectOf(sentence), await rectOf(panelOf(page).getByRole("heading", {name: "علي حسن"})), await rectOf(page.getByRole("banner"))];
            expect(strip.top, "under the bar").toBeGreaterThanOrEqual(bar.bottom - 1);
            expect(strip.bottom, "over the panel's title").toBeLessThanOrEqual(title.top);
            await expectOnTop(panelOf(page).getByRole("button", {name: "رجوع", exact: true}), "the back button under it");
        }
    });

    test("on a tablet the page's result can still be read and pressed behind the panel @PART-118", async ({page}) => {
        await page.setViewportSize({width: 1024, height: 768});
        await openScene(page, "Page with a panel");
        await tell(page, {result: true});
        const undo = page.getByRole("button", {name: "تراجع", exact: true});
        await expectOnTop(undo, "«تراجع»");
        await undo.click();
        await expect.poll(() => logOf(page), {message: "it acts"}).toEqual(["undo"]);
        await expect(panelOf(page), "and the panel stays").toBeVisible();
    });

    for (const size of ["computer", "tablet", "phone"] as const) {
        test(`its buttons stay at its bottom, and the focused field is never under them, ${size} @PART-113`, async ({page}) => {
            // The tablet lying down is not as tall as the panel's fields
            await page.setViewportSize(size === "tablet" ? {width: 1024, height: 700} : SIZES[size]);
            await openScene(page, "Page with a panel");
            await settle(page);
            const before = await rectOf(save(page));
            expect((await rectOf(panelOf(page))).bottom - before.bottom, "at the bottom of the panel").toBeLessThanOrEqual(32);
            await panelOf(page).getByRole("textbox").first().focus();
            for (let index = 2; index <= 14; index++) {
                await page.keyboard.press("Tab");
                await expect(panelOf(page).getByRole("textbox", {name: `سؤال ${index}`, exact: true})).toBeFocused();
                expect(await page.evaluate(() => window.gallery.covered(document.activeElement!)), `field ${index}`).toBeNull();
            }
            expect(await rectOf(save(page)), "the buttons didn't move").toEqual(before);
            await expectInside(page, save(page), "the button");
        });

        test(`it closes alone, the page keeps its scroll, and the focus returns to what opened it, ${size} @PART-114`, async ({page}) => {
            await page.setViewportSize(SIZES[size]);
            await openScene(page, "Page");
            const opener = page.getByRole("button", {name: "افتح مريم عبد الله", exact: true});
            const button = (name: string) => () => panelOf(page).getByRole("button", {name, exact: true}).click();
            const ways: [string, () => Promise<void>][] = [["Esc", () => page.keyboard.press("Escape")], size === "phone" ? ["back", button("رجوع")] : ["close", button("إغلاق")]];
            for (const [way, close] of ways) {
                await opener.scrollIntoViewIfNeeded();
                const [before, place] = [await scrolled(page), await rectOf(opener)];
                expect(before, "the page is scrolled").toBeGreaterThan(0);
                await opener.click();
                await expect(panelOf(page)).toBeVisible();
                await settle(page);
                await close();
                await expect(panelOf(page), `${way}: the panel closes`).toBeHidden();
                await settle(page);
                await expect(opener, `${way}: the focus is on what opened it`).toBeFocused();
                expect(await scrolled(page), `${way}: the same scroll`).toBe(before);
                expect(await rectOf(opener), `${way}: the line in the same place`).toEqual(place);
            }
        });
    }

    for (const size of ["computer", "tablet", "phone"] as const)
        test(`a pressed button in it goes away: the focus stays in the panel, on what took its place, else on its title, ${size} @PART-232`, async ({page}) => {
            await page.setViewportSize(SIZES[size]);
            await page.clock.install();
            await openScene(page, "Panel whose buttons go");
            await settle(page);
            const button = (name: string) => panelOf(page).getByRole("button", {name, exact: true});
            const title = panelOf(page).getByRole("heading", {name: "علي حسن"});
            for (const [first, second] of [["سجّل الوصول", "أدخله الآن"], ["حضّر الملف", "سلّم الملف"], ["اتصل به", null]] as const) {
                // Within the half second of a double press Enter does nothing where the pressed button is gone
                await page.clock.runFor(600);
                await button(first).focus();
                await page.keyboard.press("Enter");
                await expect(button(first)).toHaveCount(0);
                if (second) {
                    await expect(button(second), `what took the place of «${first}»`).toBeFocused();
                    await page.clock.runFor(600);
                    await page.keyboard.press("Enter");
                    await expect(button(second)).toHaveCount(0);
                }
                await expect(title, `the panel's title after «${second ?? first}»`).toBeFocused();
            }
        });

    test("the page beside a panel is in the order of Tab with it @PART-004", async ({page}) => {
        await page.setViewportSize({width: 1100, height: 600});
        await openScene(page, "Page with a panel", {lang: "en"});
        expect((await focusWalk(page)).faults).toEqual([]);
    });
});
