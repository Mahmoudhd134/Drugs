import type {Page} from "@playwright/test";
import {expect, settled, signIn, test} from "../support/fixtures.ts";
import {shownMenu} from "../support/foundation.ts";
import {expectInside, nextPress, rectOf, SIZES} from "../support/gallery.ts";
import {FOUNDATION_TEXTS, type FoundationTexts} from "../support/texts-foundation.ts";
import {trialClinic} from "../support/trial.ts";
import {expectNoCutOrOverlap, expectNotCut} from "../support/ux.ts";

// The clinic's details in the real application, in a trial clinic: docs/features/foundation/tech.md. The projects give Arabic,
// English and the phone.

const DETAILS = {shortName: "عيادة النور", phone: "01000000099", address: "12 شارع النيل"};
/** The phone as it stands in the window: a mobile in three groups. */
const GROUPED = "0100 000 0099";
const WIDTHS = [1366, 768, 390, 320];

const field = (page: Page, name: string) => page.getByRole("textbox", {name});
const save = (page: Page, f: FoundationTexts) => page.getByRole("button", {name: f.profile.save, exact: true});
const theWindow = (page: Page, f: FoundationTexts) => page.getByRole("dialog", {name: f.profile.confirm});
/** On a phone the window's button may lie where «save» was pressed: a press there within half a second counts as the second of a double one. */
const confirm = async (page: Page, f: FoundationTexts) => {
    const change = theWindow(page, f).getByRole("button", {name: f.profile.change, exact: true});
    await expect(change).toBeVisible();
    await nextPress(page);
    await change.click();
};
const expectDetails = async (page: Page, f: FoundationTexts, {shortName, phone, address}: typeof DETAILS) => {
    await expect(field(page, f.profile.shortName)).toHaveValue(shortName);
    await expect(field(page, f.profile.phone)).toHaveValue(phone);
    await expect(field(page, f.profile.address)).toHaveValue(address);
};

/** Tab, and nothing else, until this has the focus. */
const tabTo = async (page: Page, target: ReturnType<typeof field>, what: string) => {
    for (let i = 0; i < 40; i++) {
        if (await target.evaluate(element => element === document.activeElement)) return;
        await page.keyboard.press("Tab");
    }
    throw new Error(`Tab never comes to ${what}`);
};

test.describe("The clinic's details @area:access", () => {
    test("the owner opens the setup line, writes the three, saves and confirms: it says that it is done, and they are there after a reload @CLIN-027",
        async ({page, lang, data, healthy}) => {
            const f = FOUNDATION_TEXTS[lang];
            const clinic = await trialClinic(data);
            await signIn(page, clinic.owner.phone, "asIs", "/setup");
            await page.getByRole("main").getByRole("link", {name: f.lines[4]}).click();
            await expect(page).toHaveURL(/\/clinic-profile$/);
            await expectDetails(page, f, {shortName: "", phone: "", address: ""});

            await field(page, f.profile.shortName).fill(DETAILS.shortName);
            await field(page, f.profile.phone).fill(DETAILS.phone);
            await field(page, f.profile.address).fill(DETAILS.address);
            await save(page, f).click();
            const dialog = theWindow(page, f);
            await expect(dialog.getByText(f.profile.effect)).toBeVisible();
            for (const value of [DETAILS.shortName, GROUPED, DETAILS.address]) await expect(dialog).toContainText(value);
            await confirm(page, f);
            await expect(page.getByText(f.profile.saved).first()).toBeVisible();
            await expect(dialog).toHaveCount(0);

            await page.reload();
            await settled(page);
            await expectDetails(page, f, DETAILS);
            await healthy();
        });

    test("a save without an answer for 10 seconds: we don't know, neither failed nor saved, and the text stays @CLIN-022", async ({page, lang, data}) => {
        const f = FOUNDATION_TEXTS[lang];
        const clinic = await trialClinic(data);
        await signIn(page, clinic.owner.phone, "asIs", "/clinic-profile");
        await page.route("**/api/v1/clinic-profile", route => route.request().method() === "PUT" ? undefined : route.continue());
        await field(page, f.profile.phone).fill(DETAILS.phone);
        await save(page, f).click();
        await confirm(page, f);
        await expect(page.getByText(f.profile.unknown).first()).toBeVisible({timeout: 15_000});
        await expect(page.getByText(f.profile.notSaved)).toHaveCount(0);
        await expect(page.getByText(f.profile.saved)).toHaveCount(0);
        await expect(field(page, f.profile.phone)).toHaveValue(DETAILS.phone);
    });

    test("the page and its window at every width: every word is whole and the checks find nothing @CLIN-028", async ({page, lang, data, healthy}) => {
        const f = FOUNDATION_TEXTS[lang];
        const clinic = await trialClinic(data);
        await signIn(page, clinic.owner.phone, "asIs", "/clinic-profile");
        for (const width of WIDTHS) {
            await test.step(`${width} px`, async () => {
                await page.setViewportSize({width, height: 700});
                await page.goto("/clinic-profile");
                await settled(page);
                await expect(field(page, f.profile.shortName)).toBeVisible();
                await expectNoCutOrOverlap(page.locator("body"), `the page at ${width} px`);
                await expectNotCut(page.getByRole("main").locator("p, label, h1, h2, button"), `the page's words at ${width} px`);
                await expectNotCut(save(page, f), `«${f.profile.save}» at ${width} px`);
                await healthy();

                await field(page, f.profile.shortName).fill(DETAILS.shortName);
                await field(page, f.profile.address).fill("12 شارع النيل، الدور الثالث، أمام محطة المترو، بجوار صيدلية الشفاء، المعادي");
                await save(page, f).click();
                const dialog = theWindow(page, f);
                await expect(dialog).toBeVisible();
                await expectNoCutOrOverlap(dialog, `the window at ${width} px`);
                await expectNotCut(dialog.locator("p, h2, h3, dt, dd, button"), `the window's words at ${width} px`);
                await healthy();
                await page.keyboard.press("Escape");
                await expect(dialog).toHaveCount(0);
                // Back to an empty form, so that the next width isn't asked about text that isn't saved
                await field(page, f.profile.shortName).fill("");
                await field(page, f.profile.address).fill("");
            });
        }
    });

    test("on a phone «save» is on the screen from the start, in the place of the menu at the bottom, and covers no field that has the focus @CLIN-048", async ({page, t, lang, data}) => {
        const f = FOUNDATION_TEXTS[lang];
        const clinic = await trialClinic(data);
        await page.setViewportSize(SIZES.phone);
        await signIn(page, clinic.owner.phone, "asIs", "/setup");
        const menu = shownMenu(page, f, t.navMain);
        await expect(menu).toHaveCount(1);
        const place = await rectOf(menu);
        expect(place.bottom, "the menu is at the bottom of the screen").toBeGreaterThan(SIZES.phone.height - 2);

        await page.goto("/clinic-profile");
        await settled(page);
        await expect(field(page, f.profile.address)).toBeVisible();
        await expectInside(page, save(page, f), `«${f.profile.save}»`);
        expect(await page.evaluate(() => window.scrollY), "nobody scrolled").toBe(0);
        await expect(menu, "the menu is gone").toHaveCount(0);
        const button = await rectOf(save(page, f));
        const middle = (button.top + button.bottom) / 2;
        expect(middle, "where the menu was").toBeGreaterThan(place.top);
        expect(middle, "where the menu was").toBeLessThan(place.bottom);

        for (const part of ["shortName", "phone", "address"] as const) {
            await tabTo(page, field(page, f.profile[part]), f.profile[part]);
            await expectInside(page, field(page, f.profile[part]), f.profile[part]);
            await expect.poll(async () => (await rectOf(field(page, f.profile[part]))).bottom - (await rectOf(save(page, f))).top, {message: `${f.profile[part]} ends above «${f.profile.save}»`})
                .toBeLessThanOrEqual(0);
        }
    });

    test("on the computer «save» stands after the fields, for the eye and for Tab @CLIN-048", async ({page, lang, data}) => {
        const f = FOUNDATION_TEXTS[lang];
        const clinic = await trialClinic(data);
        await page.setViewportSize(SIZES.computer);
        await signIn(page, clinic.owner.phone, "asIs", "/clinic-profile");
        await settled(page);
        await tabTo(page, field(page, f.profile.address), f.profile.address);
        const [last, button] = [await rectOf(field(page, f.profile.address)), await rectOf(save(page, f))];
        expect(button.top, "under the last field").toBeGreaterThanOrEqual(last.bottom);
        await page.keyboard.press("Tab");
        await expect(save(page, f)).toBeFocused();
    });

    test("by keyboard alone: from the setup line to the three values saved @CLIN-028", async ({page, lang, data}) => {
        const f = FOUNDATION_TEXTS[lang];
        const clinic = await trialClinic(data);
        await signIn(page, clinic.owner.phone, "asIs", "/setup");
        await tabTo(page, page.getByRole("main").getByRole("link", {name: f.lines[4]}), "the setup line");
        await page.keyboard.press("Enter");
        await expect(page).toHaveURL(/\/clinic-profile$/);
        for (const part of ["shortName", "phone", "address"] as const) {
            await expect(field(page, f.profile[part])).toBeVisible();
            await tabTo(page, field(page, f.profile[part]), f.profile[part]);
            await page.keyboard.type(DETAILS[part]);
        }
        await tabTo(page, save(page, f), f.profile.save);
        await page.keyboard.press("Enter");
        const dialog = theWindow(page, f);
        await expect(dialog).toBeVisible();
        await tabTo(page, dialog.getByRole("button", {name: f.profile.change, exact: true}), f.profile.change);
        await page.keyboard.press("Enter");
        await expect(page.getByText(f.profile.saved).first()).toBeVisible();
        await expect(dialog).toHaveCount(0);
        await page.reload();
        await settled(page);
        await expectDetails(page, f, DETAILS);
    });
});
