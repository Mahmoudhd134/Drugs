import type {Page} from "@playwright/test";
import {expect, loginViaUi, settled, signIn, test} from "../support/fixtures.ts";
import {drugRow} from "../support/catalog.ts";
import {besideSetupNames, namesOf, openMoreOptions, readFrame, setupNames, shownMenu} from "../support/foundation.ts";
import {unique} from "../support/phones.ts";
import {FOUNDATION_TEXTS} from "../support/texts-foundation.ts";
import {LANGUAGE_NAMES, UX_TEXTS} from "../support/texts-ux.ts";
import {TRIAL_ROLES, trialClinic, trialRole} from "../support/trial.ts";
import {expectContextLabel, hasBottomBar, openSwitchClinic, pickerEntry, sidebarEntries} from "../support/ui.ts";
import {addDrugToRx, protocolCard, shownName} from "../support/ux.ts";

// A trial clinic's frame, setup page and first screen, and an ordinary clinic beside it that has none of them:
// docs/features/foundation/business.md «شاشات العيادة التجريبية» and tech.md "In the SPA".

/** Everything of the new pages stands under this root (docs/features/foundation/tech.md "The look"). */
const newRoot = (page: Page) => page.locator("[data-clinic-ui]");

test.describe("A trial clinic's screens @area:access", () => {
    test("whatever their role, a member gets the same five names and the setup page, where the clinic's details alone say something, to who may edit them; the first screen follows what they may open @PLACE-020 @PLACE-021 @PLACE-031 @PLACE-077 @CLIN-030 @smoke",
        async ({page, t, lang, data, healthy}) => {
            const f = FOUNDATION_TEXTS[lang];
            const clinic = await trialClinic(data);
            const members = [{role: "Owner", phone: clinic.owner.phone, name: clinic.owner.fullName, first: "/"}];
            for (const role of ["Secretary", "Assistant"] as const) {
                const {id} = await trialRole(data, clinic, TRIAL_ROLES[role], `${role} ${unique()}`);
                const staff = await data.staff(clinic, {roles: [id]});
                members.push({role, phone: staff.phone, name: staff.fullName, first: "/setup"});
            }

            for (const {role, phone, name, first} of members) {
                await test.step(role, async () => {
                    await page.context().clearCookies();
                    await loginViaUi(page, t, phone);
                    await expectContextLabel(page, clinic.name);
                    await expect.poll(() => new URL(page.url()).pathname).toBe(first);
                    if (first === "/") await expect(page.getByRole("heading", {level: 1, name: UX_TEXTS[lang].rxTitle})).toBeVisible();
                    else await expect(page.getByRole("heading", {level: 1, name: f.setup})).toBeVisible();
                    await expect(page.getByText(t.noPermissionTitle)).toHaveCount(0);
                    await settled(page);

                    const other = LANGUAGE_NAMES[lang === "ar" ? "en" : "ar"];
                    expect(await readFrame(page, f, t.navMain, name)).toEqual({menu: f.menu, account: [other, t.logout]});

                    await page.goto("/setup");
                    await settled(page);
                    const pages = role === "Owner" ? [t.navPrescription, t.navProtocols, t.navDrugs] : [];
                    await expect(page.getByRole("heading", {name: f.currentPages})).toHaveCount(pages.length ? 1 : 0);
                    expect(await setupNames(page)).toEqual([...f.lines, ...pages]);
                    // No other line has a page yet, so none says anything
                    const beside = role === "Owner" ? {[f.lines[4]]: f.profile.lineOfNothing} : {};
                    expect(await besideSetupNames(page)).toEqual(beside);
                    await openMoreOptions(page, f);
                    expect(await setupNames(page)).toEqual([...f.lines, ...f.moreLines, ...pages]);
                    expect(await besideSetupNames(page)).toEqual(beside);
                    await healthy();
                });
            }
        });

    test("the owner's «current pages»: prescription, protocols and drugs at their addresses, each works, and back is the same place @PLACE-025",
        async ({page, t, lang, data, healthy}) => {
            const f = FOUNDATION_TEXTS[lang];
            const clinic = await trialClinic(data);
            const drug = await data.drug(clinic);
            const protocol = await data.protocol(clinic, [drug]);
            await signIn(page, clinic.owner.phone, "asIs", "/setup");
            const block = page.getByRole("region", {name: f.currentPages});
            const link = (name: string) => block.getByRole("link", {name, exact: true});
            const addresses = await block.getByRole("link").evaluateAll(all => all.map(one => one.getAttribute("href")));
            expect(await namesOf(block.getByRole("link"))).toEqual([t.navPrescription, t.navProtocols, t.navDrugs]);
            expect(addresses).toEqual(["/", "/protocols", "/drugs"]);

            await openMoreOptions(page, f);
            await link(t.navProtocols).scrollIntoViewIfNeeded();
            const scrolled = await page.evaluate(() => window.scrollY);
            expect(scrolled, "the page is longer than the screen").toBeGreaterThan(0);
            await link(t.navProtocols).click();
            await expect(page).toHaveURL(/\/protocols$/);
            await protocolCard(page, protocol.name).getByText(protocol.name, {exact: true}).click();
            await expect(page).toHaveURL(new RegExp(`/protocols/${protocol.id}$`));
            await expect(page.getByRole("textbox", {name: t.protocolName})).toHaveValue(protocol.name);
            await healthy();
            await page.goBack();
            await expect(protocolCard(page, protocol.name)).toBeVisible();
            await page.goBack();
            await expect(page).toHaveURL(/\/setup$/);
            await expect(page.getByRole("button", {name: f.moreOptions, exact: true})).toHaveAttribute("aria-expanded", "true");
            await expect.poll(async () => Math.abs(await page.evaluate(() => window.scrollY) - scrolled)).toBeLessThanOrEqual(1);
            await expect(link(t.navProtocols)).toBeFocused();

            await link(t.navDrugs).click();
            await expect(page).toHaveURL(/\/drugs$/);
            await page.goto("/drugs?source=own&view=list");
            await expect(drugRow(page, drug.name)).toBeVisible();
            await expect(page.getByRole("button", {name: t.addDrug})).toBeVisible();
            await healthy();

            await page.goto("/setup");
            await link(t.navPrescription).click();
            await expect(page.getByText(t.rxEmpty, {exact: true})).toBeVisible();
            await addDrugToRx(page, t, drug.name);
            await expect(page.getByText(t.rxEmpty, {exact: true})).toHaveCount(0);
            await expect(shownName(page, drug.name)).toBeVisible();
            await healthy();
        });

    test("today's pages keep their colours at night @PLACE-025", async ({page, t, data, healthy}) => {
        const clinic = await trialClinic(data);
        await signIn(page, clinic.owner.phone, "asIs", "/protocols");
        const heading = page.getByRole("heading", {level: 1, name: t.protocolsTitle});
        /** The heading's colour and the first ground behind it. */
        const colours = () => heading.evaluate(element => {
            let ground: Element | null = element;
            while (ground && /^(transparent|rgba\(0, 0, 0, 0\))$/.test(getComputedStyle(ground).backgroundColor)) ground = ground.parentElement;
            return [getComputedStyle(element).color, ground && getComputedStyle(ground).backgroundColor];
        });
        await page.emulateMedia({colorScheme: "light"});
        const byDay = await colours();
        await page.emulateMedia({colorScheme: "dark"});
        expect(await colours()).toEqual(byDay);
        await healthy();
    });
});

test.describe("An ordinary clinic beside a trial one @area:access", () => {
    test("an assistant logs in to the menu, pages and buttons of before, and the setup page's address is an unknown one @ACT-017 @PLACE-024 @smoke",
        async ({page, t, lang, data, healthy}) => {
            const f = FOUNDATION_TEXTS[lang];
            const clinic = await data.clinic();
            const drug = await data.drug(clinic);
            const protocol = await data.protocol(clinic, [drug]);
            const assistant = await data.staff(clinic, {roles: ["Assistant"]});
            const expectAsBefore = async () => {
                await expectContextLabel(page, clinic.name);
                await expect(newRoot(page)).toHaveCount(0);
                for (const name of [f.setup, f.currentPages, ...f.menu]) await expect(page.getByText(name, {exact: true})).toHaveCount(0);
                const bar = page.getByRole("banner");
                await expect(bar.getByRole("button", {name: UX_TEXTS[lang].language})).toBeVisible();
                await expect(bar.getByRole("button", {name: t.account})).toBeVisible();
            };

            await loginViaUi(page, t, assistant.phone);
            await expect(page.getByRole("heading", {level: 1, name: UX_TEXTS[lang].rxTitle})).toBeVisible();
            await expect.poll(() => new URL(page.url()).pathname).toBe("/");
            await expectAsBefore();
            expect(await sidebarEntries(page, t)).toEqual([t.navPrescription, t.navProtocols, t.navDrugs]);
            for (const button of [UX_TEXTS[lang].quickCopy, UX_TEXTS[lang].editAndCopy]) await expect(page.getByRole("button", {name: button, exact: true})).toBeVisible();
            await healthy();

            for (const unknown of ["/setup", "/setup/services", "/no-such-page"]) {
                await page.goto(unknown);
                await expect(page.getByRole("heading", {level: 1, name: UX_TEXTS[lang].rxTitle}), unknown).toBeVisible();
                expect(new URL(page.url()).pathname, unknown).toBe("/");
                await expectAsBefore();
            }

            await page.goto("/drugs?source=own&view=list");
            await expect(drugRow(page, drug.name).getByRole("button", {name: t.edit})).toBeVisible();
            await expect(drugRow(page, drug.name).getByRole("button", {name: t.delete})).toHaveCount(0);
            await expect(page.getByRole("button", {name: t.addDrug})).toBeVisible();
            await expectAsBefore();

            await page.goto("/protocols");
            await expect(protocolCard(page, protocol.name)).toBeVisible();
            await expect(protocolCard(page, protocol.name).getByRole("button", {name: t.delete})).toHaveCount(0);
            await expect(page.getByRole("link", {name: t.newProtocol})).toBeVisible();
            await expectAsBefore();
        });

    test("one person switches both ways: the whole frame changes with the clinic's name, and an ordinary clinic never loads the new one @PLACE-026",
        async ({page, t, lang, data, healthy}) => {
            const f = FOUNDATION_TEXTS[lang];
            const u = unique();
            const ordinary = await data.clinic({name: `Ordinary ${u}`});
            const trial = await trialClinic(data, {name: `Trial ${u}`, ownerPhone: ordinary.owner.phone});
            const frameFiles: string[] = [];
            page.on("request", request => {
                if (/TrialClinicLayout/.test(request.url())) frameFiles.push(request.url());
            });
            const other = LANGUAGE_NAMES[lang === "ar" ? "en" : "ar"];
            const expectOrdinary = async () => {
                await expectContextLabel(page, ordinary.name);
                await expect(page.getByText(trial.name, {exact: true})).toHaveCount(0);
                await expect(newRoot(page)).toHaveCount(0);
                for (const name of f.menu) await expect(page.getByText(name, {exact: true})).toHaveCount(0);
                expect(await sidebarEntries(page, t)).toEqual([t.navPrescription, t.navProtocols, t.navDrugs]);
            };

            await signIn(page, ordinary.owner.phone, {clinicId: ordinary.id});
            await expectOrdinary();
            expect(frameFiles).toEqual([]);

            await openSwitchClinic(page, t);
            await pickerEntry(page, trial.name).click();
            await expectContextLabel(page, trial.name);
            expect(await readFrame(page, f, t.navMain, trial.owner.fullName)).toEqual({menu: f.menu, account: [other, t.switchContext, t.logout]});
            expect(frameFiles.length, "only now").toBeGreaterThan(0);
            await expect(page.getByText(ordinary.name, {exact: true})).toHaveCount(0);
            await expect(page.getByRole("button", {name: t.account, exact: true})).toHaveCount(0);
            await expect(page.getByRole("button", {name: t.navMenu})).toHaveCount(0);
            await expect(shownMenu(page, f, t.navMain).getByRole("link", {name: t.navDrugs, exact: true})).toHaveCount(0);
            if (!hasBottomBar(page)) await expect(shownMenu(page, f, t.navMain).getByRole("link")).toHaveText([f.setup]);
            await healthy();

            await openSwitchClinic(page, t, trial.owner.fullName);
            await pickerEntry(page, ordinary.name).click();
            await expectOrdinary();
            await healthy();
        });
});
