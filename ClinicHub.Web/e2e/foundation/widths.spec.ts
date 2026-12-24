import type {Locator} from "@playwright/test";
import {expect, settled, signIn, test} from "../support/fixtures.ts";
import {expectUncovered, setupLines, shownMenu, tabThrough} from "../support/foundation.ts";
import {FOUNDATION_TEXTS} from "../support/texts-foundation.ts";
import {trialClinic} from "../support/trial.ts";
import {hasBottomBar} from "../support/ui.ts";
import {expectNoCutOrOverlap, expectNotCut} from "../support/ux.ts";

// The menu and the setup page from the smallest phone to the computer (docs/features/foundation/tech.md "In the SPA",
// docs/design/ui-parts.md "Frame"). The projects give Arabic and English.

/** Clear of the bars that stay on the screen: a button half under the bottom one can be scrolled free of it. */
const toTheMiddle = (button: Locator) => button.evaluate(element => element.scrollIntoView({block: "center", behavior: "instant"}));

const WIDTHS = [1366, 768, 390, 320];

test.describe("A trial clinic's menu and setup page at every width @area:access", () => {
    test("every name is whole, nothing covers it, and the keyboard goes through what can be pressed in order @PLACE-028",
        async ({page, t, lang, data, healthy}) => {
            const f = FOUNDATION_TEXTS[lang];
            const clinic = await trialClinic(data);
            await signIn(page, clinic.owner.phone, "asIs", "/setup");
            const links = [t.navPrescription, t.navProtocols, t.navDrugs];

            for (const width of WIDTHS) {
                await test.step(`${width} px`, async () => {
                    await page.setViewportSize({width, height: 760});
                    await page.goto("/setup");
                    await settled(page);
                    await expect(page.getByRole("heading", {name: f.currentPages})).toBeVisible();

                    // The one line with a page of its own: the clinic's details
                    const details = f.lines[4];
                    const expected = hasBottomBar(page) ? [f.skip, details, f.moreOptions, ...links, f.more]
                        : [f.skip, f.setup, clinic.owner.fullName, details, f.moreOptions, ...links];
                    const stops = await tabThrough(page, expected.length, async words => {
                        if (words === f.moreOptions) await page.keyboard.press("Enter");
                    });
                    expect(stops).toEqual(expected);

                    await expect(setupLines(page)).toHaveCount(f.lines.length + f.moreLines.length + links.length);
                    const menu = shownMenu(page, f, t.navMain).getByRole("listitem");
                    await toTheMiddle(page.getByRole("button", {name: f.moreOptions, exact: true}));
                    await expectNoCutOrOverlap(page.locator("body"), `${width} px`);
                    await expectNotCut(setupLines(page), `the lines at ${width} px`);
                    await expectNotCut(menu, `the menu at ${width} px`);
                    await expectUncovered(setupLines(page), `${width} px`);
                    await expectUncovered(menu, `${width} px`);
                    await healthy();
                });
            }
        });

    test("the same with the modules' sentences, their pages and a part that couldn't be shown @PLACE-028", async ({page, t, lang, healthy}) => {
        const f = FOUNDATION_TEXTS[lang];
        const [services, changes] = [f.lines[2], f.moreLines[6]];
        const address = `/__harness/foundation/index.html?lang=${lang}&announce=services,forms,printouts&missing&fail=printouts&again=fail#/setup`;

        for (const width of WIDTHS) {
            await test.step(`${width} px`, async () => {
                await page.setViewportSize({width, height: 760});
                await page.goto("about:blank");
                await page.goto(address);
                await settled(page);
                await expect(page.getByText(f.failed, {exact: true})).toHaveCount(1);

                const clinicToday = f.menu[3];
                const expected = hasBottomBar(page) ? [f.skip, services, f.tryAgain, f.moreOptions, changes, clinicToday, f.more]
                    : [f.skip, clinicToday, f.setup, f.person, services, f.tryAgain, f.moreOptions, changes];
                const stops = await tabThrough(page, expected.length, async words => {
                    if (words === f.moreOptions) await page.keyboard.press("Enter");
                });
                expect(stops).toEqual(expected);

                await expect(setupLines(page)).toHaveCount(f.lines.length + f.moreLines.length);
                await toTheMiddle(page.getByRole("button", {name: f.moreOptions, exact: true}));
                await expectNoCutOrOverlap(page.locator("body"), `${width} px`);
                await expectNotCut(setupLines(page), `the lines at ${width} px`);
                await expectUncovered(setupLines(page), `${width} px`);
                await expectUncovered(shownMenu(page, f, t.navMain).getByRole("listitem"), `${width} px`);
                await healthy();
            });
        }
    });
});
