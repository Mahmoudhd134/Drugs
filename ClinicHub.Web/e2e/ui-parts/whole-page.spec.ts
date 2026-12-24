import type {Page} from "@playwright/test";
import {expect, test} from "../support/fixtures.ts";
import {expectOnTop, logOf, onlyOnce, openExample, SIZES} from "../support/gallery.ts";
import type {Lang} from "../support/texts.ts";

/** The example of a whole page (docs/design/ui-parts.md § Result message, § A whole page), when the answer of an act in its panel never comes. */

const TEXTS = {
    ar: {
        person: "منى سعيد", stop: "أوقف دخول منى سعيد", reason: /^السبب/, typed: "تركت العمل", checkNow: "تأكد الآن", tryAgain: "حاول مرة أخرى",
        unknown: "لا نعرف هل توقف الدخول. تأكد قبل أن تكرر.", done: "توقف دخول منى سعيد", failed: "لم يتوقف دخول منى سعيد",
    },
    en: {
        person: "Mona Said", stop: "Stop Mona Said's access", reason: /^Reason/, typed: "She left us", checkNow: "Check now", tryAgain: "Try again",
        unknown: "We don't know if access was stopped. Check before you repeat it.", done: "Mona Said's access was stopped", failed: "Mona Said's access wasn't stopped",
    },
};

test.describe("Parts: a whole page whose act got no answer @area:ux", () => {
    onlyOnce();

    for (const lang of ["ar", "en"] as Lang[]) {
        const t = TEXTS[lang];
        for (const size of ["computer", "phone"] as const) {
            const panel = (page: Page) => page.getByRole("complementary", {name: t.person});
            const button = (page: Page, name: string) => page.getByRole("button", {name, exact: true});
            /** Types the reason and stops the person's access; nobody knows whether it was done. */
            const stopWithoutAnswer = async (page: Page, check?: "not") => {
                await page.setViewportSize(SIZES[size]);
                await openExample(page, "page", "Whole page", {lang, answer: "unknown", wait: 100, ...(check ? {check} : {})});
                await button(page, t.person).click();
                await panel(page).getByRole("textbox", {name: t.reason}).fill(t.typed);
                await button(page, t.stop).click();
                await expect(page.getByRole("status").filter({hasText: t.unknown}), "it says that nobody knows").toBeVisible();
                await expect(panel(page), "the panel is closed").toHaveCount(0);
                await expectOnTop(button(page, t.checkNow), "the check");
                for (const other of [t.stop, t.tryAgain]) await expect(button(page, other), `«${other}» isn't offered beside it`).toHaveCount(0);
                await button(page, t.checkNow).click();
            };

            test(`the check finds out that it wasn't saved: the panel opens again with what was typed, ${lang}, ${size} @PART-270`, async ({page}) => {
                await stopWithoutAnswer(page, "not");
                await expect(panel(page)).toBeVisible();
                await expect(panel(page).getByRole("textbox", {name: t.reason}), "what was typed").toHaveValue(t.typed);
                await expect(page.getByRole("alert").filter({hasText: t.failed}), "the result says that it wasn't done").toBeVisible();
                await expect(button(page, t.checkNow)).toHaveCount(0);
                await expect(button(page, t.stop), "to try again").toBeEnabled();
                expect(await logOf(page), "done once, asked once").toEqual([`stop ${t.person}`, `check ${t.person}`]);
            });

            test(`the check finds out that it was saved: the result becomes the done one, ${lang}, ${size} @PART-270`, async ({page}) => {
                await stopWithoutAnswer(page);
                await expect(page.getByRole("status").filter({hasText: t.done}), "the result says that it was done").toBeVisible();
                await expect(page.getByText(t.unknown)).toHaveCount(0);
                await expect(button(page, t.checkNow)).toHaveCount(0);
                await expect(panel(page), "the panel stays closed").toHaveCount(0);
                expect(await logOf(page), "done once, asked once").toEqual([`stop ${t.person}`, `check ${t.person}`]);
            });
        }
    }
});
