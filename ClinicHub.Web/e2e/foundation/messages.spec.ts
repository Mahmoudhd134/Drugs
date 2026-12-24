import type {Locator, Page} from "@playwright/test";
import {expect, settled, signIn, test} from "../support/fixtures.ts";
import {read, shownMenu} from "../support/foundation.ts";
import {expectInside, expectNear, rectOf} from "../support/gallery.ts";
import {forgetLooks} from "../support/look.ts";
import {unique} from "../support/phones.ts";
import {addLines} from "../support/print.ts";
import {RxPage, rxDrug} from "../support/rx.ts";
import {FOUNDATION_TEXTS} from "../support/texts-foundation.ts";
import {RX_TEXTS} from "../support/texts-rx.ts";
import {trialClinic} from "../support/trial.ts";
import {expectContextLabel, expectPicker, openSwitchClinic, pickerEntry} from "../support/ui.ts";
import {animationsDone, expectNotCut} from "../support/ux.ts";

// What lies over the page from outside a trial clinic's frame: docs/design/ui-parts.md "Frame" (`--frame-end-height`),
// docs/tech/overview.md "Dismissing". The projects give Arabic and English; the tests set their own screens.

const TEXTS = {
    ar: {
        changed: "تغيّر شكل «عيادة المثال». كل الأزرار في مكانها.", finish: "أنهِ المثال", left: "نموذج لم يكتمل: 1",
        message: "حُفظ الدور «الطبيب المقيم في العيادة المسائية»",
    },
    en: {
        changed: "The look of “Example clinic” has changed. Every button is where it was.", finish: "Finish the example", left: "Unfinished form: 1",
        message: "The role “Resident doctor of the evening clinic” is saved",
    },
};
/** Between a message and what is under it. */
const EDGE = 16;

const frameEnd = (page: Page) => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--frame-end-height"));
/** The box of a message of today's pages, by its text. */
const messageBox = (page: Page, text: string) => page.locator("[data-rht-toaster] > div").filter({hasText: text});
/** On how many lines the longest of the names stands. */
const mostLines = (names: Locator) => names.evaluateAll(all => Math.max(...all.map(element => {
    const words = document.createRange();
    words.selectNodeContents(element.querySelector("span") ?? element);
    const middles = [...words.getClientRects()].filter(({width}) => width > 1).map(({top, height}) => top + height / 2).sort((a, b) => a - b);
    return middles.filter((middle, index) => index === 0 || middle - middles[index - 1] > 5).length;
})));

test.describe("A message over a trial clinic's frame @area:ux", () => {
    for (const {what, left, work} of [
        {what: "the bottom bar", left: 0, work: false},
        {what: "the return strip above the bottom bar", left: 2, work: false},
        {what: "the main button", left: 0, work: true},
        {what: "the return strip above the main button", left: 2, work: true},
    ]) {
        test(`«the look has changed» and one of today's messages stand above ${what} @LOOK-097`, async ({page, t, lang, isMobile}) => {
            test.skip(isMobile, "the test sets its own screens");
            const w = TEXTS[lang];
            const tell = (detail: { look?: { theme: string }; toast?: string }) =>
                page.evaluate(told => { window.dispatchEvent(new CustomEvent("harness", {detail: told})); }, detail);

            for (const screen of [{width: 320, height: 568}, {width: 390, height: 844}, {width: 768, height: 1024}]) {
                await test.step(`${screen.width} px`, async () => {
                    await page.setViewportSize(screen);
                    await page.goto("about:blank");
                    await page.goto(`/__harness/foundation/index.html?lang=${lang}&left=${left}${work ? "&work" : ""}#/setup`);
                    await settled(page);
                    await expect(page.getByRole("heading", {level: 1, name: FOUNDATION_TEXTS[lang].setup})).toBeVisible();
                    await tell({look: {theme: "nabd"}});
                    await page.evaluate(() => { window.location.hash = "#/example"; });

                    const sentence = page.getByRole("status").filter({hasText: /تغيّر شكل|has changed/}).locator("p");
                    await expect(sentence).toBeVisible();
                    expect(read(await sentence.textContent())).toBe(w.changed);
                    const menu = shownMenu(page, FOUNDATION_TEXTS[lang], t.navMain);
                    const main = page.getByRole("button", {name: w.finish, exact: true});
                    const strip = page.getByRole("listitem").filter({hasText: w.left});
                    await expect(menu).toHaveCount(work ? 0 : 1);
                    await expect(main).toHaveCount(work ? 1 : 0);
                    await expect(strip).toHaveCount(left ? 1 : 0);
                    if (!work && screen.width === 320) {
                        expect(await mostLines(menu.getByRole("listitem")), "names of more than one line").toBeGreaterThanOrEqual(2);
                    }

                    const ends = [work ? main : menu, ...left ? [strip] : []];
                    const top = async () => Math.min(...(await Promise.all(ends.map(rectOf))).map(rect => rect.top));
                    const expectAbove = async (message: Locator, name: string) => {
                        await expect.poll(async () => (await top()) - (await rectOf(message)).bottom, {message: `${name}: px above ${what}`})
                            .toBeGreaterThanOrEqual(0);
                        await expectInside(page, message, name);
                        await expectNotCut(message, name);
                    };
                    await expectAbove(sentence, "the sentence");
                    // Both read at one moment: the height may still change with the page that just came
                    await expect.poll(async () => {
                        const [height, start] = await Promise.all([frameEnd(page), top()]);
                        const kept = parseFloat(height) - (screen.height - start);
                        return kept >= -1 && kept <= EDGE ? "the real one, with no more than its own margin" : `${kept} px more`;
                    }, {message: "the height kept"}).toBe("the real one, with no more than its own margin");

                    await tell({toast: w.message});
                    await expect(messageBox(page, w.message)).toBeVisible();
                    await animationsDone(page);
                    await expectAbove(messageBox(page, w.message), "the message");
                    await forgetLooks(page);
                });
            }
            await page.setViewportSize({width: 1366, height: 768});
            await expect.poll(() => frameEnd(page), {message: "nothing is kept on the computer"}).toBe("0px");
        });
    }

    test("on a phone a message is above the trial clinic's bottom bar; out of that frame nothing of its height is left, and in an ordinary clinic a message is where it was @PLACE-042",
        async ({page, t, lang, data}) => {
            test.slow();
            await page.setViewportSize({width: 320, height: 568});
            const u = unique();
            const trial = await trialClinic(data, {name: `Trial ${u}`});
            const ordinary = await data.clinic({name: `Ordinary ${u}`, ownerPhone: trial.owner.phone});
            const rt = RX_TEXTS[lang];
            const rx = new RxPage(page, rt);
            /** The message of a drug that is there already: how far its end is from the screen's. */
            const messageOf = async (clinic: typeof trial) => {
                const drug = await rxDrug(data, clinic, {name: `Zdrug ${unique()}`});
                await addLines(rx, data, clinic, [drug]);
                await rx.openDrugsTab();
                await rx.addDrug(drug.name);
                const message = messageBox(page, rt.alreadyAdded(drug.name));
                await expect(message).toBeVisible();
                await animationsDone(page);
                await expectInside(page, message, "the message");
                await expectNotCut(message, "the message");
                return 568 - (await rectOf(message)).bottom;
            };

            await signIn(page, trial.owner.phone, {clinicId: trial.id});
            await expectContextLabel(page, trial.name);
            const fromEnd = await messageOf(trial);
            const menu = await rectOf(shownMenu(page, FOUNDATION_TEXTS[lang], t.navMain));
            expect(menu.height).toBeGreaterThan(0);
            expectNear(parseFloat(await frameEnd(page)), menu.height, "the height kept");
            expectNear(fromEnd, menu.height + EDGE, "the message from the end of the screen, above the bar");

            await openSwitchClinic(page, t, trial.owner.fullName);
            await expectPicker(page, t);
            expect(await frameEnd(page), "clinic choice").toBe("");
            await pickerEntry(page, ordinary.name).click();
            await expectContextLabel(page, ordinary.name);
            expectNear(await messageOf(ordinary), EDGE, "the message from the end of the screen");
            expect(await frameEnd(page), "the ordinary clinic").toBe("");
        });
});
