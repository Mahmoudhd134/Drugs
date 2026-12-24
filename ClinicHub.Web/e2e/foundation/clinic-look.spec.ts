import type {Page} from "@playwright/test";
import type {ClinicHandle} from "../support/data.ts";
import {expect, loginViaUi, settled, signIn, type SignInTarget, test} from "../support/fixtures.ts";
import {openMoreOptions, read, readFrame} from "../support/foundation.ts";
import {expectInside, onlyOnce} from "../support/gallery.ts";
import {BARS, drawnLooks, expectBar, forgetLooks, GREEN, holdRequests, RED, watchLooks} from "../support/look.ts";
import {unique} from "../support/phones.ts";
import {addLines, expectPrintCalls, finishPrint, pdfDrawing, printButton, printedPdf, stubPrint} from "../support/print.ts";
import {dateItem, layoutL, putTemplate, staticItem, textItem} from "../support/print-template.ts";
import {RxPage, rxDrug} from "../support/rx.ts";
import {FOUNDATION_TEXTS} from "../support/texts-foundation.ts";
import {RX_TEXTS} from "../support/texts-rx.ts";
import {LANGUAGE_NAMES, UX_TEXTS} from "../support/texts-ux.ts";
import {chooseLook, trialClinic} from "../support/trial.ts";
import {expectContextLabel, expectPicker, logout, openSwitchClinic, pickerEntry} from "../support/ui.ts";
import {expectUntouchedByLeftover} from "../support/untouched.ts";

// A trial clinic's look in the application: docs/features/foundation/tech.md "The look". The letter, the logo and the preview are
// measured in the gallery (e2e/ui-parts/clinic-look.spec.ts); no clinic can choose a look yet, so it is put into the run's database.

const REFRESH = "**/api/v1/auth/refresh";
const looksRoot = (page: Page) => page.locator("[data-clinic-ui]");
const firstPaint = (page: Page) => page.locator("#clinic-first-paint");
/** The clinic's setup page on a device that knows its look: a new one would start with greys there. */
const enter = async (page: Page, phone: string, target: SignInTarget = "asIs") => {
    await signIn(page, phone, target);
    await page.goto("/setup");
    await settled(page);
};
type Choice = Parameters<typeof chooseLook>[1];
/** The page again, in a look the clinic just chose: the first load still draws the one before, which the device knows, the second this one. */
const openWith = async (page: Page, clinic: ClinicHandle, look: Choice) => {
    chooseLook(clinic, look);
    for (let load = 0; load < 2; load++) {
        await page.reload();
        await expectContextLabel(page, clinic.name);
        await settled(page);
    }
};
/** The frames from the first one with a look on. */
const fromFirstLook = async (page: Page) => {
    const drawn = await drawnLooks(page);
    return drawn.slice(drawn.findIndex(look => look !== "none"));
};

test.describe("A clinic's look: the first paint @area:ux", () => {
    test.skip(({lang}) => lang === "en", "no words in it: a computer and a phone are enough");

    test("a device that knows the clinic draws its look first, and no other before the page; also when the server can't be reached @LOOK-056 @LOOK-060 @smoke",
        async ({page, t, data, allowNetworkErrors}) => {
            const clinic = await trialClinic(data);
            chooseLook(clinic, {theme: "nabd"});
            await enter(page, clinic.owner.phone);
            await expectContextLabel(page, clinic.name);
            await expectBar(page, BARS.nabd, "the first visit");

            await watchLooks(page);
            const slow = await holdRequests(page, REFRESH);
            await page.reload({waitUntil: "commit"});
            await slow.asked;
            await expect(looksRoot(page)).toHaveCount(0);
            await expectBar(page, BARS.nabd, "before any answer");
            slow.pass();
            await expectContextLabel(page, clinic.name);
            await settled(page);
            await expectBar(page, BARS.nabd, "the page");
            await expect(firstPaint(page)).toHaveCount(0);
            expect(await fromFirstLook(page)).toEqual([BARS.nabd]);
            await page.unroute(REFRESH);

            allowNetworkErrors();
            const none = await holdRequests(page, REFRESH);
            await page.reload({waitUntil: "commit"});
            await none.asked;
            await expectBar(page, BARS.nabd, "nothing is known yet");
            none.cut();
            await expect(page.getByText(t.network, {exact: true})).toBeVisible();
            await expect(page.getByRole("button", {name: t.retry})).toBeVisible();
            await expect(firstPaint(page), "today's page, in its own colours").toHaveCount(0);
            await expect(looksRoot(page)).toHaveCount(0);
            expect(await fromFirstLook(page)).toEqual([BARS.nabd, "none"]);
        });

    test("a new device: greys; ours when the look doesn't come, until the next screen; the clinic's look at once when it comes in time @LOOK-057 @LOOK-058 @LOOK-059 @smoke",
        async ({page, t, data, lang}) => {
            const clinic = await trialClinic(data);
            chooseLook(clinic, {theme: "nabd"});
            await enter(page, clinic.owner.phone);
            await watchLooks(page);

            await forgetLooks(page);
            const late = await holdRequests(page, REFRESH);
            await page.reload({waitUntil: "commit"});
            await late.asked;
            await expectBar(page, BARS.nasim, "it didn't come");
            late.pass();
            await expectContextLabel(page, clinic.name);
            await settled(page);
            await expectBar(page, BARS.nasim, "it came late: the open screen stays");
            expect(await fromFirstLook(page)).toEqual([BARS.greys, BARS.nasim]);
            await page.getByRole("region", {name: FOUNDATION_TEXTS[lang].currentPages}).getByRole("link", {name: t.navProtocols, exact: true}).click();
            await expect(page.getByRole("heading", {level: 1, name: t.protocolsTitle})).toBeVisible();
            await expectBar(page, BARS.nabd, "the next screen");
            await expect(page.getByText(/تغيّر شكل/)).toHaveCount(0);

            await page.unroute(REFRESH);
            // In time: a busy machine may need more than 2 seconds for the page alone, so here it has a minute
            await page.addInitScript(() => {
                const wait = window.setTimeout.bind(window);
                window.setTimeout = ((act: TimerHandler, ms?: number, ...values: unknown[]) => wait(act, ms === 2_000 ? 60_000 : ms, ...values)) as typeof window.setTimeout;
            });
            await page.goto("/setup");
            await settled(page);
            await forgetLooks(page);
            const soon = await holdRequests(page, REFRESH);
            await page.reload({waitUntil: "commit"});
            await soon.asked;
            soon.pass();
            await expectContextLabel(page, clinic.name);
            await settled(page);
            expect(await fromFirstLook(page), "it came in time").toEqual([BARS.greys, BARS.nabd]);
        });
});

test.describe("A clinic's look: a change @area:ux", () => {
    test("the open screen keeps the former look; the next one has the new, with one sentence that takes no press and no focus; the one after has none @LOOK-067 @LOOK-069 @smoke",
        async ({page, t, lang, data, healthy}) => {
            const clinic = await trialClinic(data);
            chooseLook(clinic, {theme: "nabd"});
            await enter(page, clinic.owner.phone);
            await expectBar(page, BARS.nabd, "the former look");
            chooseLook(clinic, {theme: "nasim", color: GREEN});
            await page.reload();
            await expectContextLabel(page, clinic.name);
            await settled(page);
            await expectBar(page, BARS.nabd, "the open screen");
            const words = lang === "ar" ? `تغيّر شكل «${clinic.name}». كل الأزرار في مكانها.` : `The look of “${clinic.name}” has changed. Every button is where it was.`;
            const sentence = page.getByRole("status").filter({hasText: lang === "ar" ? "تغيّر شكل" : "has changed"});
            await expect(sentence).toHaveCount(0);

            await page.getByRole("region", {name: FOUNDATION_TEXTS[lang].currentPages}).getByRole("link", {name: t.navProtocols, exact: true}).click();
            await expect(sentence).toHaveCount(1);
            expect(read(await sentence.textContent())).toBe(words);
            await expectInside(page, sentence.locator("p"), "the sentence");
            const {takesPress, hasFocus} = await sentence.locator("p").evaluate(element => {
                const {left, top, width, height} = element.getBoundingClientRect();
                const under = document.elementFromPoint(left + width / 2, top + height / 2);
                return {takesPress: element.contains(under), hasFocus: element.contains(document.activeElement)};
            });
            expect({takesPress, hasFocus}).toEqual({takesPress: false, hasFocus: false});
            await expectBar(page, BARS.green, "the next screen");
            await expect(page.getByRole("heading", {level: 1, name: t.protocolsTitle})).toBeVisible();

            await page.goBack();
            await expect(page.getByRole("heading", {level: 1, name: FOUNDATION_TEXTS[lang].setup})).toBeVisible();
            await expect(sentence).toHaveCount(0);
            await expectBar(page, BARS.green, "the screen after it");
            await healthy();
        });
});

test.describe("A clinic's look: from one clinic to another @area:ux", () => {
    onlyOnce();

    test("sign-in and the choice of a clinic never have it; name, letter and colour change together; an ordinary clinic is as before, day and night @LOOK-063 @LOOK-064 @LOOK-065 @LOOK-066 @smoke",
        async ({page, t, data}) => {
            const u = unique();
            const nour = await trialClinic(data, {name: `عيادة النور ${u}`});
            const salam = await trialClinic(data, {name: `مجمع السلام ${u}`, ownerPhone: nour.owner.phone});
            const ordinary = await data.clinic({name: `عيادة الشفاء ${u}`, ownerPhone: nour.owner.phone});
            const person = nour.owner.fullName;
            chooseLook(nour, {theme: "nabd"});
            chooseLook(salam, {theme: "nasim", color: GREEN});
            const expectNoLook = async (what: string) => {
                await expect(looksRoot(page), what).toHaveCount(0);
                await expect(firstPaint(page), what).toHaveCount(0);
            };

            await enter(page, nour.owner.phone, {clinicId: nour.id});
            await expectBar(page, BARS.nabd, "the first clinic");
            await logout(page, t, person);
            await expect(page).toHaveURL(/\/login$/);
            await expectNoLook("after leaving");
            await watchLooks(page, [nour.name, salam.name]);
            await loginViaUi(page, t, nour.owner.phone);
            await expectPicker(page, t);
            await expectNoLook("the choice of a clinic");
            expect(await drawnLooks(page), "sign-in and the choice").toEqual(["none"]);

            await pickerEntry(page, salam.name).click();
            await expectContextLabel(page, salam.name);
            await openSwitchClinic(page, t, salam.owner.fullName);
            await expectNoLook("the choice again");
            await pickerEntry(page, nour.name).click();
            await expectContextLabel(page, nour.name);
            await settled(page);
            expect(await drawnLooks(page)).toEqual(["none", `${BARS.green} س ${salam.name}`, "none", `${BARS.nabd} ن ${nour.name}`]);

            await openSwitchClinic(page, t, person);
            await pickerEntry(page, ordinary.name).click();
            await expectContextLabel(page, ordinary.name);
            await expect(page.getByRole("heading", {level: 1, name: UX_TEXTS.ar.rxTitle})).toBeVisible();
            await settled(page);
            await expectNoLook("the ordinary clinic");
            const outside = () => page.evaluate(() => [document.documentElement, document.body].map(element =>
                [...element.attributes].filter(({value}) => value !== "").map(({name, value}) => `${name}=${value}`).sort()));
            const after = await outside();
            await expectUntouchedByLeftover(page, "the prescription");
            for (const [link, title] of [[t.navProtocols, t.protocolsTitle], [t.navDrugs, t.drugsTitle]]) {
                await page.getByRole("navigation").getByRole("link", {name: link, exact: true}).filter({visible: true}).click();
                await expect(page.getByRole("heading", {level: 1, name: title})).toBeVisible();
                await settled(page);
                await expectUntouchedByLeftover(page, title);
            }
            await page.goto("/");
            await expect(page.getByRole("heading", {level: 1, name: UX_TEXTS.ar.rxTitle})).toBeVisible();
            await settled(page);
            expect(after, "html and body as in a tab that never had a look").toEqual(await outside());
        });

    test("two tabs in two clinics: each keeps its own look @LOOK-070 @smoke", async ({page, t, data, newTab}) => {
        const u = unique();
        const nour = await trialClinic(data, {name: `عيادة النور ${u}`});
        const salam = await trialClinic(data, {name: `مجمع السلام ${u}`, ownerPhone: nour.owner.phone});
        chooseLook(nour, {theme: "nabd"});
        chooseLook(salam, {theme: "nasim", color: GREEN});
        await enter(page, nour.owner.phone, {clinicId: nour.id});
        await expectBar(page, BARS.nabd, "the first tab");

        const other = await newTab();
        await other.goto("/setup");
        await openSwitchClinic(other, t, nour.owner.fullName);
        await pickerEntry(other, salam.name).click();
        await expectContextLabel(other, salam.name);
        await expectBar(other, BARS.green, "the second tab");

        await expectContextLabel(page, nour.name);
        await page.getByRole("region", {name: FOUNDATION_TEXTS.ar.currentPages}).getByRole("link", {name: t.navProtocols, exact: true}).click();
        await expect(page.getByRole("heading", {level: 1, name: t.protocolsTitle})).toBeVisible();
        await expectContextLabel(page, nour.name);
        await expectBar(page, BARS.nabd, "the first tab, on its next screen");
        await expectBar(other, BARS.green, "the second tab stays");
    });
});

test.describe("A clinic's look: what it never changes @area:ux", () => {
    test("the setup page in five looks: the same colours of meaning, and every button in its place; another theme only changes widths @LOOK-054 @LOOK-084 @smoke",
        async ({page, lang, data}) => {
            test.slow();
            const f = FOUNDATION_TEXTS[lang];
            const clinic = await trialClinic(data);
            await enter(page, clinic.owner.phone);
            /** The controls and the menu's names in the page's order, with their places, and the colours that mean something. */
            const measure = async (look: Choice) => {
                await openWith(page, clinic, look);
                await openMoreOptions(page, f);
                await settled(page);
                return page.evaluate(async () => {
                    await document.fonts.ready;
                    window.scrollTo(0, 0);
                    const root = document.querySelector<HTMLElement>("[data-clinic-ui]")!;
                    const shown = [...root.querySelectorAll<HTMLElement>("button, a[href], li")].filter(element => element.checkVisibility() && element.getBoundingClientRect().width > 1);
                    const probe = document.createElement("span");
                    root.append(probe);
                    const meaning = ["danger", "danger-ink", "danger-soft", "danger-edge", "call", "on-call", "call-edge", "call-line", "paid", "paid-ink", "paid-soft", "owed-ink", "owed-soft"]
                        .map(name => {
                            probe.style.color = `var(--${name})`;
                            return `${name} ${getComputedStyle(probe).color}`;
                        });
                    probe.remove();
                    return {
                        look: root.dataset.clinicUi, meaning,
                        controls: shown.map(element => {
                            const {left, top, width, height} = element.getBoundingClientRect();
                            return {words: `${element.tagName} ${element.textContent}`, place: [left, top, width, height].map(value => Math.round(value * 2) / 2)};
                        }),
                    };
                });
            };
            const ours = await measure({theme: "nasim"});
            expect(ours.controls.length).toBeGreaterThan(10);
            for (const color of ["#07495D", "#C8102E", "#FFE98A"]) {
                const own = await measure({theme: "nasim", color});
                expect(own.look, color).toMatch(color === "#07495D" ? /^nasim$/ : /^nasim-/);
                expect(own.meaning, color).toEqual(ours.meaning);
                expect(own.controls, color).toEqual(ours.controls);
            }
            const nabd = await measure({theme: "nabd"});
            expect(nabd.look).toBe("nabd");
            expect(nabd.meaning).toEqual(ours.meaning);
            const orderAndHeights = ({controls}: typeof ours) => controls.map(({words, place}) => `${words}: ${Math.round(place[3])} px`);
            expect(orderAndHeights(nabd)).toEqual(orderAndHeights(ours));
        });

    test("it follows the device's day and night at once, and the application has no such setting @LOOK-079 @smoke", async ({page, t, lang, data}) => {
        const clinic = await trialClinic(data);
        chooseLook(clinic, {theme: "nabd", color: RED});
        await page.emulateMedia({colorScheme: "dark"});
        await enter(page, clinic.owner.phone);
        await expectBar(page, BARS.redAtNight, "at night");
        await page.emulateMedia({colorScheme: "light"});
        await expectBar(page, BARS.red, "by day");
        await page.emulateMedia({colorScheme: "dark"});
        await expectBar(page, BARS.redAtNight, "at night again");
        const {account} = await readFrame(page, FOUNDATION_TEXTS[lang], t.navMain, clinic.owner.fullName);
        expect(account).toEqual([LANGUAGE_NAMES[lang === "ar" ? "en" : "ar"], t.logout]);
        await expect(page.getByRole("button", {name: /ليل|نهار|night|dark/i})).toHaveCount(0);
    });
});

test.describe("A clinic's look: printing @area:prescription", () => {
    onlyOnce();

    test("a printed prescription is the same with a look as without one @LOOK-085 @smoke", async ({page, lang, data}) => {
        const rt = RX_TEXTS[lang];
        const clinic = await trialClinic(data);
        await putTemplate(data, clinic, layoutL({items: [textItem(), dateItem(), staticItem()]}));
        const drugs = [await rxDrug(data, clinic, {name: `Zalpha${unique()}`}), await rxDrug(data, clinic, {name: `Zbeta${unique()}`})];
        await stubPrint(page);
        await signIn(page, clinic.owner.phone);
        const rx = new RxPage(page, rt);
        await addLines(rx, data, clinic, drugs);
        const print = async () => {
            await printButton(rx.panel, rt).click();
            await expectPrintCalls(page, 1);
            const {pages, bytes} = await printedPdf(page);
            const drawing = await pdfDrawing(bytes);
            await finishPrint(page);
            return {pages, drawing};
        };
        await expectBar(page, BARS.nasim, "no look chosen");
        const without = await print();
        expect(without.pages).toHaveLength(1);

        await openWith(page, clinic, {theme: "nabd", color: RED});
        await expect(rx.lines).toHaveCount(2);
        await expectBar(page, BARS.red, "the clinic's look");
        expect(await print()).toEqual(without);
    });
});
