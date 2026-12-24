import type {Page} from "@playwright/test";
import {expect, test} from "../support/fixtures.ts";
import {expectNear, expectOnTop, logOf, nextPress, onlyOnce, openScene, rectOf, settle, SIZES, tell} from "../support/gallery.ts";
import type {Lang} from "../support/texts.ts";

/** The message round «تراجع»: the nearest box that shows its sentence too. */
const message = (page: Page) => page.getByRole("button", {name: "تراجع", exact: true}).locator("xpath=ancestor::*[contains(., 'وصل علي حسن')][1]");
/** Scrolls the page, or what scrolls in the panel, to a part of its length. */
const scrollTo = (page: Page, part: number, inPanel = false) => page.evaluate(({part, inPanel}) => {
    const panel = document.querySelector("aside, [role=complementary]");
    const area = inPanel ? [panel!, ...panel!.querySelectorAll("*")].find(e => e.scrollHeight > e.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(e).overflowY)) : document.scrollingElement;
    if (!area) throw new Error("nothing scrolls here");
    area.scrollTop = (area.scrollHeight - area.clientHeight) * part;
}, {part, inPanel});
const pressUndo = async (page: Page, times: number, what: string) => {
    await expectOnTop(message(page), `${what}: the message`);
    const undo = page.getByRole("button", {name: "تراجع", exact: true});
    await expectOnTop(undo, `${what}: «تراجع»`);
    await nextPress(page);
    await undo.click();
    await expect.poll(() => logOf(page), {message: `${what}: pressed`}).toEqual(Array<string>(times).fill("undo"));
};

test.describe("Parts: strips and the result message @area:ux", () => {
    onlyOnce();

    for (const lang of ["ar", "en"] as Lang[]) {
        test(`at 320 px a strip wraps and its buttons are whole; the no-internet strip is as wide as the page, ${lang} @PART-121`, async ({page}) => {
            await page.setViewportSize(SIZES.small);
            await openScene(page, "Seven waiting", {lang});
            const sentence = page.getByText(/^حجز لم يكتمل من مساء أمس/).filter({visible: true});
            await expect(sentence, "the phone shows the first").toHaveCount(1);
            expect(await sentence.evaluate(e => Math.max(...window.gallery.texts(e).map(node => window.gallery.linesOf(node)))), "it wraps").toBeGreaterThan(1);
            for (const name of ["أكمل الحجز", "6 آخرون ينتظرون إجراءً"]) await expectOnTop(page.getByRole("button", {name, exact: true}), `«${name}»`);
            expect(await page.evaluate(() => window.gallery.layoutFaults()), "nothing is cut").toEqual([]);

            for (const size of ["small", "computer"] as const) {
                await page.setViewportSize(SIZES[size]);
                await openScene(page, "Page without internet", {lang});
                const strip = page.getByRole("status").filter({hasText: "لا يوجد إنترنت"});
                await expectOnTop(strip, `the strip, ${size}`);
                const box = await rectOf(strip);
                expectNear(box.left, 0, `${size}: from one side`);
                expectNear(box.right, await page.evaluate(() => document.documentElement.clientWidth), `${size}: to the other`);
                expectNear(box.top, (await rectOf(page.getByRole("banner"))).bottom, `${size}: under the bar`);
            }
        });
    }

    test("of 7 waiting things the computer shows 3 and the phone one, and the button says how many are left @PART-120", async ({page}) => {
        for (const [size, shown, rest] of [["computer", 3, 4], ["phone", 1, 6]] as const) {
            await page.setViewportSize(SIZES[size]);
            await openScene(page, "Seven waiting");
            const sentences = page.getByText(/^حجز لم يكتمل من مساء أمس/).filter({visible: true});
            await expect(sentences, `${size}: the first ${shown}`).toHaveText([/علي حسن/, /منى/, /سارة محمود/].slice(0, shown));
            await expect(page.getByRole("button", {name: "أكمل الحجز"}).filter({visible: true}), `${size}: each with its button`).toHaveCount(shown);
            const more = page.getByRole("button", {name: /آخرون ينتظرون/}).filter({visible: true});
            await expect(more, `${size}: one button for the rest`).toHaveText([`${rest} آخرون ينتظرون إجراءً`]);
            await more.click();
            await expect.poll(() => logOf(page), {message: `${size}: it opens them`}).toEqual(["rest"]);
        }
    });

    for (const size of ["computer", "phone"] as const) {
        test(`the title and the facts are hidden while the message shows, and come back; the page's button stays, ${size} @PART-133`, async ({page}) => {
            await page.setViewportSize(SIZES[size]);
            await openScene(page, "Page");
            const title = page.getByRole("heading", {level: 1, name: "مرضى اليوم"});
            await expect(title).toBeVisible();
            const seen = () => page.evaluate(() => window.gallery.texts().filter(node => ["مرضى اليوم", "3 ينتظرون"].includes(node.data.trim())).length);
            const facts = await seen();
            expect(facts, "the title at least is seen").toBeGreaterThan(0);
            await tell(page, {result: true});
            await expect(message(page)).toBeVisible();
            await expect.poll(seen, {message: "neither is seen"}).toBe(0);
            await expect(title, "nor read").toHaveCount(0);
            await expectOnTop(page.getByRole("button", {name: "حجز جديد", exact: true}), "the page's own button");
            await tell(page, {result: false});
            await expect(title, "the title is back").toBeVisible();
            await expect.poll(seen, {message: "and what was seen with it"}).toBe(facts);
        });

        test(`the message and «تراجع» are on the screen and can be pressed at any scroll, ${size} @PART-131`, async ({page}) => {
            await page.setViewportSize(SIZES[size]);
            await openScene(page, "Page with a result");
            for (const [index, part] of [0, .5, 1].entries()) {
                await scrollTo(page, part);
                await settle(page);
                await pressUndo(page, index + 1, `scrolled to ${part}`);
            }
        });
    }

    test("a panel that fills the phone, scrolled to its end, has the message at its top @PART-132", async ({page}) => {
        await page.setViewportSize(SIZES.phone);
        await openScene(page, "Page with a panel");
        await scrollTo(page, 1, true);
        await tell(page, {result: true});
        await settle(page);
        await pressUndo(page, 1, "over the panel");
        const panel = await rectOf(page.getByRole("complementary", {name: "علي حسن"}));
        expect((await rectOf(message(page))).top - panel.top, "at the top of the panel").toBeLessThan(80);
    });
});
