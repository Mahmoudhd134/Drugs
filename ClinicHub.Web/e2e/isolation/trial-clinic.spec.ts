import {expect, signIn, test} from "../support/fixtures.ts";
import {drugRow} from "../support/catalog.ts";
import {unique} from "../support/phones.ts";
import {TREE_TEXTS} from "../support/texts-rx.ts";
import {trialClinic} from "../support/trial.ts";
import {DrugTreeUi} from "../support/tree.ts";
import {expectContextLabel, openSwitchClinic, pickerEntry} from "../support/ui.ts";

test.describe("A trial clinic beside an ordinary one @area:isolation", () => {
    test("its owner works in it as in any clinic, then switches to their ordinary one: nothing of the trial clinic is there @TRIAL-027",
        async ({page, t, lang, data, healthy}) => {
            const u = unique();
            const trial = await trialClinic(data, {name: `Trial ${u}`});
            const ordinary = await data.clinic({name: `Ordinary ${u}`, ownerPhone: trial.owner.phone});
            const trialDrug = await data.drug(trial, `Drug T ${u}`);
            const ownDrug = await data.drug(ordinary, `Drug O ${u}`);
            const tree = new DrugTreeUi(page, page.locator("main"), TREE_TEXTS[lang]);

            const me = page.waitForResponse(response => new URL(response.url()).pathname === "/api/v1/me" && response.ok());
            await signIn(page, trial.owner.phone, {clinicId: trial.id});
            expect((await (await me).json() as { context: { isTrial?: boolean } }).context.isTrial, "really a trial clinic").toBe(true);
            await expectContextLabel(page, trial.name);
            await page.getByRole("tab", {name: t.rxTabDrugs}).click();
            await tree.addDrug(trialDrug.name);
            await expect(page.getByText(t.rxEmpty)).toHaveCount(0);
            await healthy();

            await openSwitchClinic(page, t, trial.owner.fullName);
            await expect(pickerEntry(page, trial.name)).toBeVisible();
            await pickerEntry(page, ordinary.name).click();
            await expectContextLabel(page, ordinary.name);
            await expect(page.getByText(t.rxEmpty), "its own prescription, empty").toBeVisible();
            await page.goto("/drugs?source=own&view=list");
            await expect(drugRow(page, ownDrug.name)).toBeVisible();
            await expect(drugRow(page, trialDrug.name)).toHaveCount(0);
            await healthy();
        });
});
