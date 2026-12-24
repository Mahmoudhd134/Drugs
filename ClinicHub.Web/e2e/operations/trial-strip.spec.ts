import type {Page} from "@playwright/test";
import {expect, settled, signIn, signInSuperAdmin, test} from "../support/fixtures.ts";
import {type Data, READ_ONLY} from "../support/data.ts";
import {unique} from "../support/phones.ts";
import {
    closeEditor,
    expectOnlySheetPrinted,
    expectPrintCalls,
    inPrintMedia,
    moveMouseOff,
    openEditor,
    openPrescription,
    printButton,
    printedPdf,
    printRoot,
    printSheets,
    stubPrint,
} from "../support/print.ts";
import {A5, COMPUTER_ONLY, type Layout, ONE_LANGUAGE, openDesigner, staticItem, tabPath, textItem} from "../support/print-template.ts";
import {categorySelect} from "../support/shared.ts";
import {
    expectNoStrip,
    expectStopsClear,
    expectStripClear,
    placesOf,
    scrollToEnd,
    scrollToTop,
    serveDeployment,
    STRIP_TEXTS,
    stripOf,
} from "../support/strip.ts";
import type {Texts} from "../support/texts.ts";
import {trialClinic} from "../support/trial.ts";
import {closeSidebar, expectContextLabel, expectPicker, navTo, openAccountMenu, openSidebar, openSwitchClinic, pickerEntry} from "../support/ui.ts";
import {animationsDone, dialog, expectNoDialog, open, pageChecks, textsOf} from "../support/ux.ts";

/** The strip of a trial copy on the real pages: docs/features/operations/tech.md "The strip", business.md «القواعد التشغيلية». */

const MISSING_CLINIC = 2_000_000_000;
const missingClinic = {status: 404, method: "GET", path: new RegExp(`^/api/v1/admin/clinics/${MISSING_CLINIC}(/|$)`)};

/** The screens of the case: a small phone, a phone, a tablet, a laptop. */
const SCREENS = [{width: 320, height: 568}, {width: 390, height: 844}, {width: 768, height: 1024}, {width: 1366, height: 768}];

/** Each kind of page in turn: sign-in, clinic choice, the clinic's pages, "no permission", an unknown address, the platform, a clinic that doesn't exist. */
const visitPages = async (page: Page, t: Texts, data: Data, check: (what: string) => Promise<void>) => {
    const u = unique();
    const clinic = await data.clinic({name: `First ${u}`});
    await data.clinic({name: `Second ${u}`, ownerPhone: clinic.owner.phone});
    const protocol = await data.protocol(clinic, [await data.drug(clinic)]);
    const reader = await data.staff(clinic, {roles: [(await data.role(clinic, READ_ONLY)).id]});

    await open(page, "/login");
    await expect(page.getByRole("textbox", {name: t.phone})).toBeVisible();
    await check("sign-in");
    await signIn(page, clinic.owner.phone, "asIs", "/select-clinic");
    await expectPicker(page, t);
    await check("clinic choice");

    await signIn(page, clinic.owner.phone, {clinicId: clinic.id});
    await expect(page.getByText(t.rxEmpty, {exact: true})).toBeVisible();
    await check("prescription");
    for (const path of ["/drugs", "/protocols", "/protocols/new", `/protocols/${protocol.id}`]) {
        await open(page, path);
        await expectContextLabel(page, clinic.name);
        await expect(page).toHaveURL(new RegExp(`${path}(\\?|$)`));
        await check(path);
    }
    await open(page, "/no-such-page");
    await expectContextLabel(page, clinic.name);
    await check("an unknown address");

    await signIn(page, reader.phone, "asIs", "/protocols/new");
    await expect(page.getByText(t.noPermissionTitle, {exact: true})).toBeVisible();
    await check("no permission");

    await signInSuperAdmin(page);
    await check("the platform's clinics");
    for (const path of ["/admin/clinics/new", "/admin/drugs", "/admin/categories", `/admin/clinics/${clinic.id}`, tabPath(clinic)]) {
        await open(page, path);
        await expectContextLabel(page, t.platform);
        await expect(page).toHaveURL(new RegExp(`${path}(\\?|$)`));
        await check(path);
    }
    await open(page, `/admin/clinics/${MISSING_CLINIC}`);
    await expect(page.getByText(t.clinicNotFoundTitle, {exact: true})).toBeVisible();
    await check("clinic not found");
};

test.describe("The strip of a trial copy @area:ux", () => {
    test("sign-in, clinic choice, the clinic's pages, the platform, «لا توجد صلاحية» and a page that isn't there: the strip is at the top of each, whole, over no button or field @RUN-020",
        async ({page, t, lang, data, allowApiErrors}) => {
            test.slow();
            allowApiErrors(missingClinic);
            await serveDeployment(page, true);
            await visitPages(page, t, data, what => expectStripClear(page, lang, what));
        });

    test("a real copy: no page has the strip or a place for it, and nothing moves when the answer comes @RUN-024",
        async ({page, t, lang, data, allowApiErrors}) => {
            test.skip(lang !== "ar", ONE_LANGUAGE);
            test.slow();
            allowApiErrors(missingClinic);

            // The answer kept back: what the page looks like before it
            let answer = () => { /* set below */ };
            const kept = new Promise<void>(resolve => { answer = resolve; });
            await page.route("**/api/v1/deployment", async route => {
                await kept;
                await route.fulfill({json: {isTrialCopy: false}});
            });
            await page.goto("/login");
            await expect(page.getByRole("textbox", {name: t.phone})).toBeVisible();
            await page.evaluate(() => document.fonts.ready);
            await animationsDone(page);
            const before = await placesOf(page);
            const answered = page.waitForResponse("**/api/v1/deployment");
            answer();
            await answered;
            await settled(page);
            expect(await placesOf(page), "everything is where it was").toEqual(before);

            await visitPages(page, t, data, what => expectNoStrip(page, lang, what));
        });

    test("sign-in, clinic choice and the platform, 320 to 1366 px, scrolled to the top and to the end: the whole sentence shows, and no button or field is under it @RUN-023",
        async ({page, t, lang, data, isMobile}) => {
            test.skip(isMobile, "the test sets its own screens");
            test.slow();
            await serveDeployment(page, true);
            const eachScreen = async (what: string) => {
                for (const screen of SCREENS) {
                    await page.setViewportSize(screen);
                    await scrollToTop(page);
                    await expectStripClear(page, lang, `${what}, ${screen.width} px, top`);
                    await scrollToEnd(page);
                    await expectStripClear(page, lang, `${what}, ${screen.width} px, end`);
                }
            };

            await open(page, "/login");
            await eachScreen("sign-in");
            const clinic = await data.clinic();
            await data.clinic({ownerPhone: clinic.owner.phone});
            await signIn(page, clinic.owner.phone, "asIs", "/select-clinic");
            await expectPicker(page, t);
            await eachScreen("clinic choice");
            await signInSuperAdmin(page, "/admin/clinics/new");
            await expect(page.getByRole("button", {name: t.createClinic, exact: true})).toBeVisible();
            await eachScreen("a new clinic");
            await open(page, `/admin/clinics/${clinic.id}/staff`);
            await expect(page.getByRole("button", {name: t.addStaff})).toBeVisible();
            await eachScreen("a clinic's staff");
        });

    test("clinic choice and a clinic's roles, longer than the screen, with the keyboard alone, there and back: no stop of Tab is under the strip @RUN-030",
        async ({page, t, lang, data, isMobile}) => {
            test.skip(isMobile, "the test sets its own screens");
            test.slow();
            await serveDeployment(page, true);
            const u = unique();
            const clinic = await data.clinic({name: `Clinic 0 ${u}`});
            const others = Array.from({length: 9}, (_, i) => `Clinic ${i + 1} ${u}`);
            for (const name of others) await data.clinic({name, ownerPhone: clinic.owner.phone});
            const roles = Array.from({length: 9}, (_, i) => `Role ${i} ${u}`);
            for (const name of roles) await data.role(clinic, READ_ONLY, name);

            const onEachScreen = async (what: string, names: string[]) => {
                for (const screen of [SCREENS[0], {width: 1366, height: 500}]) {
                    await test.step(`${what}, ${screen.width} px`, async () => {
                        await page.setViewportSize(screen);
                        await page.reload();
                        await settled(page);
                        await expect(page.getByText(names.at(-1)!).first()).toBeVisible();
                        const {stops, furthest} = await expectStopsClear(page, lang, `${what}, ${screen.width} px`);
                        for (const name of names) expect(stops.some(stop => stop.includes(name)), `Tab comes to ${name}`).toBe(true);
                        expect(furthest, "the page scrolled for the focus").toBeGreaterThan(100);
                    });
                }
            };
            await signIn(page, clinic.owner.phone, "asIs", "/select-clinic");
            await expectPicker(page, t);
            await onEachScreen("clinic choice", others);
            await signInSuperAdmin(page, `/admin/clinics/${clinic.id}/roles`);
            await onEachScreen("a clinic's roles", roles);
        });

    for (const screen of SCREENS) {
        test(`the prescription at ${screen.width} px, scrolled or not, with the account menu, the drawer, the dosing window and its list, the editor and a toast open: no button or field is under the strip, and nothing over it @RUN-023`,
            async ({page, t, lang, data, isMobile}) => {
                test.skip(isMobile, "the test sets its own screens");
                test.slow();
                const {u} = textsOf(lang);
                await serveDeployment(page, true);
                await page.setViewportSize(screen);
                const name = unique();
                const {rx, rt, drugs} = await openPrescription(page, data, lang, null,
                    Array.from({length: 14}, (_, i) => ({name: `Zdrug${i} ${name}`, description: "One drop"})));
                const clear = (what: string, beside?: string) => expectStripClear(page, lang, `${what}, ${screen.width} px`, {beside});

                await scrollToTop(page);
                await clear("the page's top");
                const scrolled = await scrollToEnd(page);
                if (screen.width < 768) expect(scrolled, "long enough to scroll").toBeGreaterThan(100);
                await clear("the page's end");

                await openAccountMenu(page, t);
                await expect(page.getByRole("menuitem", {name: t.logout})).toBeInViewport({ratio: 1});
                await clear("the account menu");
                await page.keyboard.press("Escape");
                await expect(page.getByRole("menu")).toHaveCount(0);

                if (screen.width < 900) {
                    const {nav} = await openSidebar(page, t);
                    await clear("the drawer");
                    await expect(nav.getByRole("link").last()).toBeInViewport({ratio: 1});
                    await closeSidebar(page);
                }

                const dosing = await rx.editLine(rx.line(13));
                await clear("the dosing window");
                await expect(dosing.getByRole("button", {name: t.save, exact: true})).toBeInViewport({ratio: 1});
                await dosing.getByRole("combobox", {name: u.frequency}).click();
                await expect(page.getByRole("option").first()).toBeInViewport({ratio: 1});
                await clear("a list of the dosing window");
                await page.keyboard.press("Escape");
                await expect(page.getByRole("listbox")).toHaveCount(0);
                await dosing.getByRole("button", {name: t.cancel, exact: true}).click();
                await expectNoDialog(page);

                const editor = await openEditor(page, rt);
                await clear("the editor");
                await expect(editor.getByRole("button", {name: t.close, exact: true})).toBeInViewport({ratio: 1});
                await closeEditor(editor, rt);
                await expectNoDialog(page);

                // A drug that is there already, picked again: its toast stays 4 s
                await rx.openDrugsTab();
                await rx.addDrug(drugs[0].name);
                await clear("a toast", u.alreadyAdded(drugs[0].name));
            });
    }

    test("the drugs page with a new drug's window and its long list, and a long protocol with its stuck drug panel, 320 to 1366 px: no button or field is under the strip, and nothing over it @RUN-023",
        async ({page, t, lang, data, isMobile}) => {
            test.skip(isMobile, "the test sets its own screens");
            test.slow();
            await serveDeployment(page, true);
            const clinic = await data.clinic();
            const name = unique();
            // One login of the owner first: the drugs made side by side share it
            await data.ownerApi(clinic);
            const drugs = await Promise.all(Array.from({length: 14}, (_, i) => data.drug(clinic, `Zdrug${i} ${name}`)));
            const protocol = await data.protocol(clinic, drugs);
            await signIn(page, clinic.owner.phone, "asIs", "/drugs?view=list");

            for (const screen of SCREENS) {
                await test.step(`${screen.width} px`, async () => {
                    const clear = (what: string) => expectStripClear(page, lang, `${what}, ${screen.width} px`);
                    await page.setViewportSize(screen);
                    await open(page, "/drugs?view=list");
                    await clear("the drugs");
                    await scrollToEnd(page);
                    await clear("the drugs' end");
                    await scrollToTop(page);

                    await page.getByRole("button", {name: t.addDrug}).click();
                    const form = dialog(page);
                    await clear("the new drug's window");
                    await expect(form.getByRole("button", {name: t.save, exact: true})).toBeInViewport({ratio: 1});
                    await categorySelect(form, lang).click();
                    await expect(page.getByRole("option").nth(1)).toBeVisible();
                    await clear("the list of categories");
                    await page.keyboard.press("Escape");
                    await expect(page.getByRole("listbox")).toHaveCount(0);
                    await form.getByRole("button", {name: t.cancel, exact: true}).click();
                    await expectNoDialog(page);

                    await open(page, `/protocols/${protocol.id}`);
                    await expect(page.getByText(drugs[13].name, {exact: true}).first()).toBeVisible();
                    await clear("a long protocol");
                    if (screen.width >= 900) {
                        // Stuck on a computer: below the app bar, which the strip moved down
                        await page.evaluate(() => window.scrollTo(0, 200));
                        const panel = page.locator("main .MuiPaper-root").filter({has: page.getByPlaceholder(t.searchDrugs)});
                        const bar = page.getByRole("banner");
                        await expect.poll(async () => (await panel.boundingBox())!.y - ((await bar.boundingBox())!.y + (await bar.boundingBox())!.height),
                            {message: "the drug panel is below the app bar"}).toBeGreaterThanOrEqual(0);
                        await clear("a long protocol, scrolled");
                    }
                    await scrollToEnd(page);
                    await clear("a long protocol's end");
                });
            }
        });

    test("a prescription and the page itself printed from a trial copy: the strip isn't on the paper, and the paper is the same as a real copy's @RUN-022",
        async ({page, lang, data}) => {
            test.skip(lang !== "ar", ONE_LANGUAGE);
            test.slow();
            const deployment = await serveDeployment(page, true);
            const u = unique();
            const layout: Layout = {schemaVersion: 1, page: A5, items: [textItem(), staticItem({text: `Zstatic${u}`})]};
            const {rx, rt} = await openPrescription(page, data, lang, layout, [{name: `Zone${u}`}, {name: `Ztwo${u}`}]);

            const print = async () => {
                await expect(rx.lines).toHaveCount(2);
                await expect(printButton(rx.panel, rt)).toBeEnabled();
                await moveMouseOff(page);
                // The toast of the protocol just added is only there the first time
                await expect(page.locator("[data-rht-toaster] > div")).toHaveCount(0);
                const places = await inPrintMedia(page, async () => {
                    await expect(stripOf(page, lang), "no strip under print media").toBeHidden();
                    return placesOf(page);
                });
                await printButton(rx.panel, rt).click();
                await expectPrintCalls(page, 1);
                await expectOnlySheetPrinted(page);
                const sheets = await printSheets(page);
                const prescription = await printedPdf(page);
                await expect(printRoot(page), "the print ended").toHaveCount(0);
                await moveMouseOff(page);
                const itself = await printedPdf(page);
                return {places, sheets, prescription: prescription.pages, itself: itself.pages};
            };

            await expect(stripOf(page, lang)).toBeVisible();
            const trial = await print();
            await expectStripClear(page, lang, "back on the screen after the prints");

            deployment.isTrialCopy = false;
            await page.reload();
            await settled(page);
            await expect(stripOf(page, lang)).toHaveCount(0);
            const real = await print();

            expect(trial.sheets, "a sheet").toHaveLength(1);
            expect(trial.sheets, "the prescription's sheet").toEqual(real.sheets);
            expect(trial.prescription, "the prescription's PDF").toEqual(real.prescription);
            expect(trial.places, "the page itself under print media").toEqual(real.places);
            expect(trial.itself, "the page's own PDF").toEqual(real.itself);
        });

    test("a print template's test page from a trial copy: the strip isn't on it, and the paper is the same as a real copy's @RUN-022",
        async ({page, lang, data, isMobile}) => {
            test.skip(isMobile, COMPUTER_ONLY);
            test.skip(lang !== "ar", ONE_LANGUAGE);
            await stubPrint(page);
            const deployment = await serveDeployment(page, true);
            const layout: Layout = {schemaVersion: 1, page: A5, items: [textItem(), staticItem({text: `Zstatic${unique()}`})]};
            const {designer} = await openDesigner(page, data, lang, layout);

            const print = async () => {
                await moveMouseOff(page);
                await designer.testPrint.click();
                await expectPrintCalls(page, 1);
                await expectOnlySheetPrinted(page);
                return {sheets: await printSheets(page), pdf: (await printedPdf(page)).pages};
            };

            await expectStripClear(page, lang, "the designer");
            const trial = await print();
            deployment.isTrialCopy = false;
            await page.reload();
            await settled(page);
            await expect(stripOf(page, lang)).toHaveCount(0);
            expect(trial, "the test page").toEqual(await print());
        });

    test("for a screen reader the strip is one part of the page of its own, announced by nothing and the same one from page to page; axe finds nothing @RUN-027",
        async ({page, t, lang, data, isMobile}) => {
            test.skip(isMobile, "the part is the same on a phone");
            await serveDeployment(page, true);
            await open(page, "/login");
            const part = page.getByRole("complementary").filter({hasText: STRIP_TEXTS[lang]});
            await expect(part).toHaveCount(1);
            await pageChecks(page, "sign-in with the strip");

            const clinic = await data.clinic();
            await signIn(page, clinic.owner.phone);
            await expect(part).toHaveCount(1);
            await expect(part).toHaveText(STRIP_TEXTS[lang]);
            expect(await part.evaluate(e => e.closest("header, main, nav, [aria-live], [role=status], [role=alert], [role=log]") === null),
                "outside the page's other parts, and in nothing that is read out by itself").toBe(true);
            await pageChecks(page, "the prescription with the strip");

            const first = await part.elementHandle();
            for (const label of [t.navDrugs, t.navProtocols, t.navPrescription]) {
                await navTo(page, t, label);
                await expect(page.getByRole("navigation").getByRole("link", {name: label, exact: true})).toHaveAttribute("aria-current", "page");
                await settled(page);
                expect(await part.evaluate((e, before) => e === before, first), `${label}: the same strip, not a new one to read`).toBe(true);
            }
        });

    test("an ordinary and a trial clinic: in a trial copy both have the strip, in a real copy neither @RUN-028",
        async ({page, t, lang, data, isMobile}) => {
            test.skip(isMobile || lang !== "ar", ONE_LANGUAGE);
            const deployment = await serveDeployment(page, true);
            const u = unique();
            const trial = await trialClinic(data, {name: `Trial ${u}`});
            const ordinary = await data.clinic({name: `Ordinary ${u}`, ownerPhone: trial.owner.phone});

            await signIn(page, trial.owner.phone, {clinicId: trial.id});
            await expectContextLabel(page, trial.name);
            await expectStripClear(page, lang, "the trial clinic");
            await openSwitchClinic(page, t, trial.owner.fullName);
            await pickerEntry(page, ordinary.name).click();
            await expectContextLabel(page, ordinary.name);
            await expectStripClear(page, lang, "the ordinary clinic");

            deployment.isTrialCopy = false;
            await page.reload();
            await settled(page);
            await expectContextLabel(page, ordinary.name);
            await expectNoStrip(page, lang, "the ordinary clinic in a real copy");
            await openSwitchClinic(page, t);
            await pickerEntry(page, trial.name).click();
            await expectContextLabel(page, trial.name);
            await expectNoStrip(page, lang, "the trial clinic in a real copy");
        });
});
