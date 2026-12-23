import type {Page} from "@playwright/test";
import {expect, test} from "../support/fixtures.ts";
import {expectInside, expectNear, expectOnTop, fromStart, logOf, onlyOnce, openScene, rectOf, settle, SIZES, UI_TEXTS} from "../support/gallery.ts";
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
