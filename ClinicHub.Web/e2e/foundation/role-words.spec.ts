import type {Locator, Page} from "@playwright/test";
import {expect, signInSuperAdmin, test} from "../support/fixtures.ts";
import {expectUncovered, namesOf} from "../support/foundation.ts";
import type {ClinicHandle, Data} from "../support/data.ts";
import type {Texts} from "../support/texts.ts";
import {FOUNDATION_TEXTS} from "../support/texts-foundation.ts";
import {trialClinic, trialRole} from "../support/trial.ts";
import {expectToast} from "../support/ui.ts";
import {expectNoCutOrOverlap, expectNotCut} from "../support/ux.ts";

// The role editor of a trial clinic on the smallest phone: docs/features/foundation/tech.md "The role editor of a trial clinic",
// business.md «القواعد التشغيلية».

/** The 35 words of the base and the three of "staff and permissions", under its name. */
const WORDS = 38;
const STAFF_GROUP = {ar: "الموظفون والصلاحيات", en: "Staff and permissions"};
const PICKED = {ar: (selected: number) => `المختار: ${selected} من ${WORDS}.`, en: (selected: number) => `Selected: ${selected} of ${WORDS}.`};

const openRole = async (page: Page, t: Texts, clinic: ClinicHandle, name: string) => {
    await page.setViewportSize({width: 320, height: 700});
    await signInSuperAdmin(page, `/admin/clinics/${clinic.id}/roles`);
    await page.getByRole("button", {name: t.roleEditNamed(name)}).click();
    const dialog = page.getByRole("dialog", {name: t.roleEditTitle(name)});
    await expect(dialog.getByRole("checkbox")).toHaveCount(WORDS);
    return dialog;
};
const word = (dialog: Locator, name: string) => dialog.getByRole("checkbox", {name, exact: true});
const keysOf = async (data: Data, clinic: ClinicHandle, name: string) =>
    [...(await data.roles(clinic.id)).find(role => role.name === name)!.permissions].sort();

test.describe("The role editor of a trial clinic at 320 px @area:access", () => {
    test("the six groups in order and the sold feature after them, every word whole and within reach; a tick is saved @ACT-024", async ({page, t, lang, data, healthy}) => {
        const f = FOUNDATION_TEXTS[lang];
        const clinic = await trialClinic(data);
        const role = await trialRole(data, clinic, ["bookings.dayList", "bookings.edit"], "Front desk");
        const dialog = await openRole(page, t, clinic, role.name);
        expect(await namesOf(dialog.getByRole("region").getByRole("heading"))).toEqual([...f.groups, STAFF_GROUP[lang]]);
        await expect(dialog.getByText(PICKED[lang](2))).toBeVisible();
        await expectNoCutOrOverlap(dialog, "the editor");
        const labels = dialog.locator("label").filter({has: page.getByRole("checkbox")});
        await expect(labels).toHaveCount(WORDS);
        await expectNotCut(labels, "the words");
        await expectUncovered(labels, "the words");
        await healthy();

        await word(dialog, f.seesPatients).check();
        await expect(dialog.getByText(PICKED[lang](3))).toBeVisible();
        await dialog.getByRole("button", {name: t.save}).click();
        await expectToast(page, t.roleSaved(role.name));
        await expect(dialog).toHaveCount(0);
        expect(await keysOf(data, clinic, role.name)).toEqual(["bookings.dayList", "bookings.edit", "patients.list"]);
    });

    test("a word the role has a part of says so, and the page stays readable to a screen reader; a press gives all of it @ACT-024",
        async ({page, t, lang, data, healthy}) => {
            const f = FOUNDATION_TEXTS[lang];
            const clinic = await trialClinic(data);
            const role = await trialRole(data, clinic, ["drugs.list", "drugs.details"], "Viewer");
            const dialog = await openRole(page, t, clinic, role.name);
            const sentence = dialog.getByText(f.partOfIt, {exact: true});
            await expect(sentence).toHaveCount(1);
            await expect(word(dialog, f.managesDrugs)).toHaveAccessibleDescription(f.partOfIt);
            await expectNotCut(sentence, "the sentence");
            await expectUncovered(sentence, "the sentence");
            await expect(dialog.getByText(PICKED[lang](0))).toBeVisible();
            await healthy();

            await word(dialog, f.managesDrugs).click();
            await expect(sentence).toHaveCount(0);
            await expect(dialog.getByText(PICKED[lang](1))).toBeVisible();
            await dialog.getByRole("button", {name: t.save}).click();
            await expectToast(page, t.roleSaved(role.name));
            expect(await keysOf(data, clinic, role.name)).toEqual(["drugs.create", "drugs.delete", "drugs.details", "drugs.list", "drugs.update"]);
        });

    test("the list of roles: a role with only parts of permissions, in two lines or more, is whole beside one with whole permissions @ACT-072",
        async ({page, t, lang, data, healthy}) => {
            const clinic = await trialClinic(data);
            const parts = await trialRole(data, clinic, ["drugs.list", "drugs.details", "protocols.list"], "Viewer");
            const whole = await trialRole(data, clinic, ["patients.list", "drugs.list", "drugs.details"], "Front desk");
            await page.setViewportSize({width: 320, height: 700});
            await signInSuperAdmin(page, `/admin/clinics/${clinic.id}/roles`);
            for (const [role, words] of [
                [parts, lang === "ar" ? "جزء من صلاحية فقط: الروشتة والمطبوعات" : "Only part of a permission: Prescription and printouts"],
                [whole, lang === "ar" ? "صلاحية واحدة: المرضى" : "1 permission: Patients"],
            ] as const) {
                const row = page.getByRole("row").filter({has: page.getByRole("button", {name: t.roleEditNamed(role.name)})});
                const line = row.getByText(words, {exact: true}).filter({visible: true});
                await expect(line, role.name).toHaveCount(1);
                await expectNotCut(line, role.name);
                await expectUncovered(line, role.name);
            }
            await healthy();
        });
});
