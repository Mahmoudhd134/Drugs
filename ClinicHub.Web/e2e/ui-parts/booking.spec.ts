import type {Locator, Page} from "@playwright/test";
import {expect, test} from "../support/fixtures.ts";
import {expectInside, expectOnTop, logOf, nextPress, onlyOnce, openScene, rectOf, settle, UI_TEXTS} from "../support/gallery.ts";
import type {Lang} from "../support/texts.ts";

const DONE = ["booked علي حسن, again, 2026-12-24, 350", "done"];

const panelOf = (page: Page) => page.getByRole("complementary", {name: "حجز جديد"});
const booking = (page: Page, lang: Lang) => {
    const panel = panelOf(page);
    return {
        search: panel.getByRole("combobox", {name: "المريض"}),
        found: page.getByRole("option", {name: "علي حسن", exact: true}),
        kind: (name: string) => panel.getByRole("radio", {name, exact: true}),
        day: (name: "today" | "tomorrow" | "anotherDay") => panel.getByRole("radio", {name: UI_TEXTS[lang][name], exact: true}),
        price: panel.getByRole("textbox", {name: /^السعر/}),
        // By its text: an open list may hide the rest of the page from screen readers
        book: page.locator("button", {hasText: /^احجز$/}),
    };
};
/** Neither lies over the other; one inside the other is fine. */
const expectApart = async (one: Locator, other: Locator, what: string) => {
    const [a, b] = [await rectOf(one), await rectOf(other)];
    const over = Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
    const within = a.left >= b.left - 1 && a.right <= b.right + 1 && a.top >= b.top - 1 && a.bottom <= b.bottom + 1;
    expect(over && !within, `${what}: neither covers the other`).toBe(false);
};

test.describe("Parts: the booking panel @area:ux", () => {
    onlyOnce();

    test("a booking is made by keyboard alone, once, and the focus is never lost @PART-170", async ({page}) => {
        await openScene(page, "Booking");
        const {search, kind, day, price, book} = booking(page, "ar");
        const press = async (key: string) => {
            await page.keyboard.press(key);
            await expect.poll(() => page.evaluate(() => document.activeElement !== document.body && document.activeElement !== null), {message: `the focus after ${key}`}).toBe(true);
        };
        await expect(search, "it starts in the first field").toBeFocused();
        await page.keyboard.type("علي");
        await expect(page.getByRole("option").first()).toBeVisible();
        await press("ArrowDown");
        await press("Enter");
        await expect(search).toHaveValue("علي حسن");
        await press("Tab");
        await expect(kind("كشف"), "Tab goes to the choices").toBeFocused();
        // In Arabic the left arrow goes on
        await press("ArrowLeft");
        await expect(kind("إعادة")).toBeChecked();
        await press("Tab");
        await expect(day("today"), "then to the days").toBeFocused();
        await press("ArrowLeft");
        await expect(day("tomorrow")).toBeChecked();
        await press("Tab");
        await expect(price, "then to the price").toBeFocused();
        await page.keyboard.type("٣٥٠");
        await press("Tab");
        await expect(book, "then to the button").toBeFocused();
        await press("Enter");
        await press("Enter");
        await expect.poll(() => logOf(page)).toEqual(DONE);
        await expect(book, "the focus is still on the button").toBeFocused();
    });

    for (const width of [390, 320]) {
        test(`above the on-screen keyboard at ${width} px the field in use, what it opened and the main button are all on the screen @PART-171`, async ({page}) => {
            await page.setViewportSize({width, height: 780});
            await openScene(page, "Booking");
            const {search, found, kind, day, price, book} = booking(page, "ar");
            const step = async (what: string, field: Locator, open?: Locator) => {
                await settle(page);
                await expectOnTop(field, `${what}: the field`);
                await expectOnTop(book, `${what}: the main button`);
                await expectApart(field, book, `${what}: the field and the main button`);
                if (!open) return;
                await expectInside(page, open, `${what}: what it opened`);
                await expectApart(open, book, `${what}: what it opened and the main button`);
                await expectApart(field, open, `${what}: the field and what it opened`);
            };
            await search.click();
            await page.setViewportSize({width, height: 480});
            await page.keyboard.type("علي");
            await expect(found).toBeVisible();
            await step("search", search, page.getByRole("listbox"));
            await found.click();
            // The choices lay under what was found
            await nextPress(page);
            await kind("إعادة").click();
            await step("choices", kind("إعادة"));
            await day("anotherDay").click();
            const month = page.getByRole("grid");
            await expect(month).toBeVisible();
            await page.getByRole("spinbutton").first().click();
            await step("another day, typed", page.getByRole("spinbutton").first());
            // A month is higher than what the keyboard leaves: the day in use is what must show
            await page.keyboard.press("Tab");
            while (await page.evaluate(() => document.activeElement!.matches("[role=spinbutton]"))) await page.keyboard.press("Tab");
            for (let stop = 0; stop < 4 && !await month.evaluate(e => e.contains(document.activeElement)); stop++) await page.keyboard.press("Tab");
            await step("another day, in the month", month.locator(":focus"));
            await day("tomorrow").click();
            await step("day", day("tomorrow"));
            await price.click();
            await page.keyboard.type("350");
            await step("price", price);
            await book.click();
            await expect.poll(() => logOf(page), {message: "it is booked"}).toEqual(DONE);
        });
    }
});

test.describe("Parts: the booking panel by touch @area:ux", () => {
    onlyOnce("ar-phone");

    test("a booking is made by touch, in English and at night @PART-172", async ({page}) => {
        await page.emulateMedia({colorScheme: "dark"});
        await openScene(page, "Booking", {lang: "en"});
        const {search, found, kind, day, price, book} = booking(page, "en");
        await search.tap();
        await page.keyboard.type("علي");
        await found.tap();
        await expect(search).toHaveValue("علي حسن");
        // The choices lay under what was found
        await nextPress(page);
        await kind("إعادة").tap();
        await expect(kind("إعادة")).toBeChecked();
        await day("tomorrow").tap();
        await expect(day("tomorrow")).toBeChecked();
        await price.tap();
        await page.keyboard.type("350");
        await book.tap();
        await expect.poll(() => logOf(page), {message: "booked once"}).toEqual(DONE);
    });
});

test.describe("Parts: after the booking panel, by touch @area:ux", () => {
    onlyOnce("ar-phone");

    test("closed by its act, a second touch in its place opens no destination for 3 seconds @PART-193", async ({page}) => {
        const start = new Date("2026-12-23T18:00:00");
        await page.clock.install({time: start});
        await openScene(page, "Booking that closes", {wait: 600});
        await settle(page);
        await page.clock.pauseAt(new Date(start.getTime() + 60_000));
        // Not in the middle: in the half of the bar's one destination
        const {left, width, top, bottom} = await rectOf(booking(page, "ar").book);
        const touch = () => page.touchscreen.tap(left + width * .75, (top + bottom) / 2);
        await touch();
        await page.clock.runFor(600);
        const done = ["booked , null, null, null", "done"];
        let now = 0;
        for (const at of [300, 600, 2900]) {
            await page.clock.runFor(at - now);
            now = at;
            await expect(panelOf(page), `${at} ms: it is closed`).toBeHidden();
            await touch();
            expect(await logOf(page), `touched ${at} ms after the answer`).toEqual(done);
        }
        await page.clock.runFor(100);
        await touch();
        await expect.poll(() => logOf(page), {message: "at 3 seconds the destination opens"}).toEqual([...done, "?patients"]);
        await page.clock.resume();
    });
});
