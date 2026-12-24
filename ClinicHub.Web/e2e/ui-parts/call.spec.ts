import type {Page} from "@playwright/test";
import {expect, test} from "../support/fixtures.ts";
import {expectOnTop, logOf, onlyOnce, openScene, rectOf, settle, SIZES, tell} from "../support/gallery.ts";
import type {Lang} from "../support/texts.ts";

const enter = (page: Page) => page.getByRole("button", {name: "أدخل علي", exact: true});
const noReply = (page: Page) => page.getByRole("button", {name: /^(لا رد|No reply)$/});
const callComes = async (page: Page, call = "person") => {
    await tell(page, {call});
    await expect(enter(page)).toBeVisible();
    await settle(page);
};
/** The box in the colour of the call that its buttons stand on. */
const callBox = (page: Page) => noReply(page).evaluateHandle(button => {
    const color = window.gallery.color("call");
    const {left, right, top, bottom} = button.getBoundingClientRect();
    const box = window.gallery.all("*").find(e => {
        const own = e.getBoundingClientRect();
        return getComputedStyle(e).backgroundColor === color && own.left <= left && own.right >= right && own.top <= top && own.bottom >= bottom;
    });
    if (!box) throw new Error("no box in the colour of the call under its buttons");
    return box;
});
/** Something is typed, and the cursor is put before its last letter. */
const typeInto = async (page: Page, label: string) => {
    const field = page.getByRole("textbox", {name: label, exact: true});
    await field.click();
    await page.keyboard.type("على");
    await page.keyboard.press("Home");
    await page.keyboard.press("ArrowLeft");
    return {field, cursor: () => field.evaluate(e => (e as HTMLInputElement).selectionStart)};
};

test.describe("Parts: the doctor's call @area:ux", () => {
    onlyOnce();

    for (const size of ["computer", "phone"] as const) {
        test(`a call takes nothing from who is typing, and answering it by mouse goes back to the same place in the text, ${size} @PART-150 @PART-153`, async ({page}) => {
            await page.setViewportSize(SIZES[size]);
            for (const [scene, label] of [["Page", "ملاحظة ليلى أحمد"], ["Page with a panel", "سؤال 3"]] as const) {
                await openScene(page, scene);
                const {field, cursor} = await typeInto(page, label);
                const at = await cursor();
                expect(at, "the cursor is inside the text").toBe(1);
                await callComes(page);
                await expect(field, `${scene}: the focus stays`).toBeFocused();
                expect(await cursor(), `${scene}: the cursor stays`).toBe(at);
                await page.keyboard.type("م");
                await expect(field, `${scene}: the next letter goes where the cursor was`).toHaveValue("عملى");

                await enter(page).click();
                await expect(noReply(page), `${scene}: answered`).toBeHidden();
                await expect(field, `${scene}: the focus is back in the field`).toBeFocused();
                expect(await cursor(), `${scene}: at the same place`).toBe(2);
                await page.keyboard.type("ن");
                await expect(field).toHaveValue("عمنلى");
                expect(await logOf(page)).toEqual(["entered"]);
            }
        });

        for (const panel of ["", "fields"] as const) {
            test(`a call that comes and is answered moves nothing on the screen, ${size}${panel && ", with a panel"} @PART-151`, async ({page}) => {
                await page.setViewportSize(SIZES[size]);
                for (const part of [0, .5, 1]) {
                    await openScene(page, panel ? "Page with a panel" : "Page");
                    await page.evaluate(to => {
                        for (const e of [document.scrollingElement!, ...document.querySelectorAll("aside, aside *, [role=complementary], [role=complementary] *")]) e.scrollTop = (e.scrollHeight - e.clientHeight) * to;
                    }, part);
                    await settle(page);
                    expect(await page.evaluate(() => window.gallery.watchStill()), "there is a page to watch").toBeGreaterThan(10);
                    await callComes(page);
                    expect(await page.evaluate(() => window.gallery.movedSince()), `scrolled to ${part}: the call comes`).toEqual([]);
                    await page.evaluate(() => window.gallery.watchStill());
                    await enter(page).click();
                    await expect(noReply(page)).toBeHidden();
                    await settle(page);
                    expect(await page.evaluate(() => window.gallery.movedSince()), `scrolled to ${part}: it is answered`).toEqual([]);
                }
            });
        }
    }

    test("a page that opens with a call starts below it, also when the call grows, and doesn't scroll @PART-212", async ({page}) => {
        await page.setViewportSize(SIZES.phone);
        await openScene(page, "Page with a call");
        await settle(page);
        const title = page.getByRole("heading", {name: "مرضى اليوم"});
        const box = await callBox(page);
        const height = () => box.evaluate(e => e.getBoundingClientRect().height);
        /** From the end of the call to the title. */
        const gap = async () => (await rectOf(title)).top - await box.evaluate(e => e.getBoundingClientRect().bottom);
        await expectOnTop(title, "the title");
        const [low, before] = [await height(), await gap()];
        // As when its font arrives after it was drawn
        await page.addStyleTag({content: "header * { line-height: 2.4 !important; }"});
        await expect.poll(height, {message: "the call grew"}).toBeGreaterThan(low + 8);
        await expect.poll(async () => Math.abs(await gap() - before), {message: "its room is as high as it is"}).toBeLessThanOrEqual(1);
        expect(await page.evaluate(() => scrollY), "the page didn't scroll").toBe(0);
        await expectOnTop(title, "the title is still under it");
    });

    test("a call that comes with the first answer counts as there when the page opened: no scroll, and the title is below it @PART-216", async ({page}) => {
        await page.setViewportSize(SIZES.phone);
        await openScene(page, "Page that asks for a call");
        const title = page.getByRole("heading", {name: "مرضى اليوم"});
        await expectOnTop(title, "the title, before the answer");
        await expect(noReply(page), "no call yet").toBeHidden();
        await callComes(page);
        const box = await callBox(page);
        await expect.poll(async () => (await rectOf(title)).top - await box.evaluate(e => e.getBoundingClientRect().bottom), {message: "the title is below the call"}).toBeGreaterThanOrEqual(0);
        expect(await page.evaluate(() => scrollY), "the page didn't scroll").toBe(0);
        await expectOnTop(title, "the title");
    });

    for (const size of ["computer", "phone"] as const)
        test(`when the first answer was that there is no call, one that comes later moves nothing, ${size} @PART-217`, async ({page}) => {
            await page.setViewportSize(SIZES[size]);
            await openScene(page, "Page that asks for a call");
            await tell(page, {call: ""});
            await settle(page);
            expect(await page.evaluate(() => window.gallery.watchStill()), "there is a page to watch").toBeGreaterThan(10);
            await callComes(page);
            expect(await page.evaluate(() => window.gallery.movedSince())).toEqual([]);
        });

    for (const [lang, name] of [["ar", "اقفل أو بدّل"], ["en", "Lock or switch user"]] as [Lang, string][])
        test(`the focus stays on the lock while the call goes under the bar and back, and Tab goes on in reading order, ${lang} @PART-220`, async ({page}) => {
            const lock = page.getByRole("banner").getByRole("button", {name, exact: true});
            const expectCall = async (place: "in the bar" | "under the bar") => {
                await expect.poll(async () => {
                    const [bar, button] = [await rectOf(page.getByRole("banner")), await rectOf(noReply(page))];
                    return button.top >= bar.bottom - 1 ? "under the bar" : "in the bar";
                }, {message: "the call"}).toBe(place);
                await settle(page);
                await expect(lock, `the call is ${place}: the focus`).toBeFocused();
            };
            await page.setViewportSize({width: 1600, height: 650});
            await openScene(page, "Page", {lang});
            await tell(page, {destinations: 5});
            await callComes(page);
            await page.keyboard.press("Tab");
            await lock.focus();
            await expectCall("in the bar");

            await page.setViewportSize({width: 1100, height: 650});
            await expectCall("under the bar");
            await page.keyboard.press("Tab");
            await expect(enter(page), "after the lock comes the call").toBeFocused();
            await page.keyboard.press("Tab");
            await expect(noReply(page)).toBeFocused();
            await page.keyboard.press("Shift+Tab");
            await page.keyboard.press("Shift+Tab");
            await expect(lock).toBeFocused();

            await page.setViewportSize({width: 1600, height: 650});
            await expectCall("in the bar");
            await page.keyboard.press("Shift+Tab");
            await expect(noReply(page), "before the lock comes the call").toBeFocused();
            await page.keyboard.press("Tab");
            await expect(lock).toBeFocused();
            await page.keyboard.press("Tab");
            expect(await page.evaluate(() => document.activeElement!.closest("main") !== null), "after the lock comes the page").toBe(true);
        });

    test("on the phone what lies under the call is reached by scrolling up @PART-152", async ({page}) => {
        await page.setViewportSize(SIZES.phone);
        for (const [scene, what] of [["Page", page.getByRole("heading", {name: "مرضى اليوم"})],
            ["Page with a panel", page.getByRole("complementary").getByRole("heading", {name: "علي حسن"})]] as const) {
            await openScene(page, scene);
            await callComes(page);
            await page.mouse.move(195, 400);
            await page.mouse.wheel(0, -2000);
            await expectOnTop(what, `${scene}: its first line`);
        }
    });

    test("the call has the same colours by day and night, breathes four times, then is still @PART-156", async ({page}) => {
        await page.setViewportSize(SIZES.computer);
        for (const colorScheme of ["light", "dark"] as const) {
            await page.emulateMedia({colorScheme});
            await openScene(page, "Page");
            await tell(page, {call: "person"});
            await expect(noReply(page)).toBeVisible();
            const box = await callBox(page);
            const breaths = await page.evaluate(() => document.getAnimations().map(a => a.effect!.getComputedTiming()).filter(({iterations}) => iterations !== 1).map(({iterations, duration}) => ({iterations, duration})));
            expect(breaths, `${colorScheme}: four breaths of 1.5 seconds`).toEqual([{iterations: 4, duration: 1500}]);
            await settle(page);
            expect(await box.evaluate(e => {
                const {backgroundColor, borderTopColor, opacity} = getComputedStyle(e);
                const words = [...document.querySelectorAll("*")].find(one => one.childElementCount === 0 && one.textContent === "مطلوب الآن" && window.gallery.visible(one));
                const moving = document.getAnimations().filter(a => a.playState === "running").length;
                return {backgroundColor, borderTopColor, opacity, text: words && getComputedStyle(words).color, moving};
            }), `${colorScheme}: lit and still`).toEqual({
                backgroundColor: "rgb(255, 173, 59)", borderTopColor: "rgb(138, 74, 16)", opacity: "1", text: "rgb(50, 19, 0)", moving: 0,
            });
        }
    });

    for (const [what, change] of [["a call", {call: "person"}], ["a result", {result: true}]] as const)
        test(`on a phone ${what} over a panel doesn't hide its back button from the keyboard @PART-159`, async ({page}) => {
            await page.setViewportSize(SIZES.phone);
            await openScene(page, "Page with a panel");
            const back = page.getByRole("button", {name: "رجوع", exact: true});
            await page.getByRole("textbox", {name: "سؤال 1", exact: true}).focus();
            await tell(page, change);
            await settle(page);
            for (let press = 0; press < 3 && !await back.evaluate(e => e === document.activeElement); press++) await page.keyboard.press("Shift+Tab");
            await expect(back).toBeFocused();
            await settle(page);
            await expectOnTop(back, "the back button");
        });

    test("on the computer the search shrinks to its icon, unless someone is typing in it; the destinations stay @PART-157", async ({page}) => {
        await page.setViewportSize(SIZES.computer);
        await openScene(page, "Page");
        const bar = page.getByRole("banner");
        const search = bar.getByRole("combobox", {name: "ابحث عن مريض"});
        // By their text: an open list may hide the rest of the page from screen readers
        const places = () => Promise.all(["اليوم", "المرضى", "إعداد العيادة"].map(name => rectOf(page.locator("header a, [role=banner] a", {hasText: name}))));
        await expect(search, "without a call the search is a field").toBeVisible();
        const before = await places();
        await callComes(page);
        await expect(search, "with a call it is an icon").toBeHidden();
        await expectOnTop(bar.getByRole("button", {name: /ابحث/}), "the search's icon");
        expect(await places(), "the destinations keep their places").toEqual(before);
        await noReply(page).click();
        await expect(search, "after the call the field is back").toBeVisible();

        await search.click();
        await page.keyboard.type("علي");
        await callComes(page);
        await expectOnTop(search, "the search someone types in");
        await expect(search).toBeFocused();
        await expect(search).toHaveValue("علي");
        expect(await places(), "the destinations keep their places").toEqual(before);
    });

    test("with a name of 60 letters at 320 px the number and both buttons are whole @PART-158", async ({page}) => {
        await page.setViewportSize(SIZES.small);
        for (const lang of ["ar", "en"] as const) {
            await openScene(page, "Page", {lang});
            await callComes(page, "long");
            const number = await page.evaluateHandle(() => window.gallery.texts().find(node => node.data.trim() === "5" && !node.parentElement!.closest("main"))!.parentElement!);
            expect(await number.evaluate(e => window.gallery.covered(e)), `${lang}: the number`).toBeNull();
            for (const button of [enter(page), noReply(page)]) {
                await expectOnTop(button, `${lang}: a button of the call`);
                expect(await button.evaluate(e => e.scrollWidth <= e.clientWidth + 1), `${lang}: its words are whole`).toBe(true);
            }
        }
    });
});
