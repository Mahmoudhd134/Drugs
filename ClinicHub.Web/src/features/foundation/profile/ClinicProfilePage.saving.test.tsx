import {afterEach, describe, expect, test} from "vitest";
import {screen, waitFor, within} from "@testing-library/react";
import {connect, fieldOf, press, type ProfileTexts, renderProfile, write, WRITTEN} from "../../../test/pages/clinicProfile.ts";
import {read, reads} from "../../../test/pages/foundation.tsx";
import type {ClinicProfile} from "./api.ts";

// Saving the clinic's details, and what the page says when it wasn't done: docs/features/foundation/tech.md, what an act answers:
// docs/design/ui-parts.md "For all parts".

const ID = expect.stringMatching(/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i);
const [OTHER_PHONE, OTHER_ADDRESS] = ["01000000009", "20 شارع البحر"];

const isSaid = (sentence: string | RegExp) => screen.queryAllByText(text => typeof sentence === "string" ? read(text) === sentence : sentence.test(read(text))).length > 0;
const expectNeverSaved = (t: ProfileTexts) => expect(isSaid(t.saved), "it doesn't say that it was saved").toBe(false);
const valuesOf = (dialog: HTMLElement) => within(dialog).getAllByRole("definition").map(value => read(value.textContent));

// Whoever listens beside the page hears that the internet is back, also after a test that failed
afterEach(() => connect(true));

describe.each(["ar", "en"] as const)("saving the clinic's details (%s) @area:access", lang => {
    const open = async (profile: Partial<ClinicProfile> = WRITTEN) => {
        const page = await renderProfile({lang, profile});
        await screen.findByRole("textbox", {name: page.t.shortName});
        return page;
    };
    /** With a new phone and address typed and confirmed. */
    const change = async (page: Awaited<ReturnType<typeof open>>) => {
        await write(page.user, page.t.phone, OTHER_PHONE);
        await write(page.user, page.t.address, OTHER_ADDRESS);
        const dialog = await page.askToSave();
        await press(page.user, within(dialog).getByRole("button", {name: page.t.change}));
    };
    const expectTextStays = ({t}: { t: ProfileTexts }) =>
        expect([fieldOf(t.shortName), fieldOf(t.phone), fieldOf(t.address)].map(({value}) => value)).toEqual([WRITTEN.shortName, OTHER_PHONE, OTHER_ADDRESS]);

    test("one value changed: the window shows it alone, from and to, that it starts now, what it reaches and the act's own name @CLIN-019", async () => {
        const {user, answers, t, askToSave} = await open();
        await write(user, t.phone, OTHER_PHONE);
        const dialog = await askToSave();
        expect(within(dialog).getAllByRole("term").map(term => read(term.textContent))).toEqual([t.now, t.after]);
        expect(valuesOf(dialog)).toEqual([WRITTEN.phone, OTHER_PHONE]);
        const words = read(dialog.textContent);
        for (const other of [t.shortName, t.address, WRITTEN.shortName, WRITTEN.address]) expect(words).not.toContain(other);
        for (const sentence of [t.startsNow, t.effect]) expect(within(dialog).getByText(reads(sentence))).toBeVisible();

        await press(user, within(dialog).getByRole("button", {name: t.change}));
        await waitFor(() => expect(isSaid(t.saved)).toBe(true));
        expect(answers.puts).toEqual([{operation: ID, phone: {value: OTHER_PHONE, seen: 1}}]);
        await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    });

    test("several changed: each by its name, one missing before as «nothing», and not the one that stayed; the next save starts from what is there now @CLIN-019", async () => {
        const {user, answers, t, askToSave} = await open({...WRITTEN, address: null, numbers: {shortName: 4, phone: 2, address: 0}});
        await write(user, t.shortName, "النور");
        await write(user, t.address, OTHER_ADDRESS);
        const dialog = await askToSave();
        expect(within(dialog).getAllByRole("region").map(region => read(region.getAttribute("aria-label")))).toEqual([t.shortName, t.address]);
        expect(valuesOf(dialog)).toEqual([WRITTEN.shortName, "النور", t.nothing, OTHER_ADDRESS]);
        await press(user, within(dialog).getByRole("button", {name: t.change}));
        await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());

        await write(user, t.shortName, "");
        const next = await askToSave();
        expect(valuesOf(next)).toEqual(["النور", t.nothing]);
        await press(user, within(next).getByRole("button", {name: t.change}));
        await waitFor(() => expect(answers.profile()).toMatchObject({shortName: null, phone: WRITTEN.phone, address: OTHER_ADDRESS}));
        expect(answers.puts).toEqual([
            {operation: ID, shortName: {value: "النور", seen: 4}, address: {value: OTHER_ADDRESS, seen: 0}},
            {operation: ID, shortName: {value: "", seen: 5}},
        ]);
        expect(answers.puts[1].operation, "another press, another id").not.toBe(answers.puts[0].operation);
    });

    test.each(["the button", "Escape"])("giving up with %s saves nothing and keeps the text @CLIN-019", async way => {
        const {user, answers, t, askToSave} = await open();
        await write(user, t.phone, OTHER_PHONE);
        const dialog = await askToSave();
        if (way === "Escape") await user.keyboard("{Escape}");
        else await press(user, within(dialog).getByRole("button", {name: t.notNow}));
        await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
        expect(answers.puts).toEqual([]);
        expect(fieldOf(t.phone)).toHaveValue(OTHER_PHONE);
        expectNeverSaved(t);
        // The text is still a change to save
        expect(valuesOf(await askToSave())).toEqual([WRITTEN.phone, OTHER_PHONE]);
    });

    test("nothing changed, or changed and put back: no window and nothing is sent; one real change opens it @CLIN-020", async () => {
        const {user, answers, t, askToSave} = await open();
        await press(user, screen.getByRole("button", {name: t.save}));
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        await write(user, t.phone, OTHER_PHONE);
        await write(user, t.phone, WRITTEN.phone);
        await press(user, screen.getByRole("button", {name: t.save}));
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        expect(answers.puts).toEqual([]);
        expectNeverSaved(t);
        await write(user, t.phone, OTHER_PHONE);
        await askToSave();
    });

    test("the save failed: the page says so and keeps the text; the same press again saves it @CLIN-022", async () => {
        const page = await open();
        const {user, answers, t} = page;
        answers.how.save = "fails";
        await change(page);
        await waitFor(() => expect(isSaid(t.notSaved)).toBe(true));
        expect(isSaid(t.unknown)).toBe(false);
        expectNeverSaved(t);
        expectTextStays(page);
        answers.how.save = "saves";
        await press(user, within(screen.getByRole("dialog")).getByRole("button", {name: t.change}));
        await waitFor(() => expect(isSaid(t.saved)).toBe(true));
        await waitFor(() => expect(isSaid(t.notSaved)).toBe(false));
        expect(answers.profile()).toMatchObject({phone: OTHER_PHONE, address: OTHER_ADDRESS});
    });

    test.each([["it was saved", "lostSaved"], ["it wasn't", "lostUnsaved"]] as const)("no answer came: the page says that we don't know, and the check tells that %s, without a second save @CLIN-022", async (_what, end) => {
        const page = await open();
        const {user, answers, t} = page;
        answers.how.save = end;
        await change(page);
        await waitFor(() => expect(isSaid(t.unknown)).toBe(true));
        expect(isSaid(t.notSaved)).toBe(false);
        expectNeverSaved(t);
        expectTextStays(page);
        expect(answers.checks).toEqual([]);

        await press(user, screen.getByRole("button", {name: t.check}));
        const [told, not] = end === "lostSaved" ? [t.saved, t.notSaved] : [t.notSaved, t.saved];
        await waitFor(() => expect(isSaid(told)).toBe(true));
        expect(isSaid(not)).toBe(false);
        await waitFor(() => expect(isSaid(t.unknown), "now we know").toBe(false));
        expect(answers.checks).toEqual([answers.puts[0].operation]);
        expect(answers.puts).toHaveLength(1);
        expectTextStays(page);
    });

    test("without internet: it isn't sent, the page says why and keeps the text; with the internet back the same press saves @CLIN-022", async () => {
        const page = await open();
        const {user, answers, t} = page;
        await write(user, t.phone, OTHER_PHONE);
        await write(user, t.address, OTHER_ADDRESS);
        const dialog = await page.askToSave();
        await connect(false);
        await press(user, within(dialog).getByRole("button", {name: t.change}));
        await waitFor(() => expect(isSaid(t.notRecorded)).toBe(true));
        expect(answers.puts).toEqual([]);
        expectNeverSaved(t);
        expectTextStays(page);
        await connect(true);
        await press(user, within(screen.getByRole("dialog")).getByRole("button", {name: t.change}));
        await waitFor(() => expect(isSaid(t.saved)).toBe(true));
        expect(answers.puts).toHaveLength(1);
    });

    test("the permission was taken away meanwhile: nothing is saved, the page says so and the text stays @CLIN-023", async () => {
        const page = await open();
        const {answers, t} = page;
        answers.how.save = "notAllowed";
        await change(page);
        await waitFor(() => expect(isSaid(t.notAllowed)).toBe(true));
        expectNeverSaved(t);
        expectTextStays(page);
        expect(answers.profile()).toMatchObject({phone: WRITTEN.phone, address: WRITTEN.address});
    });

    test("someone else changed the same value meanwhile: theirs stays, the page says so and what was typed stays @CLIN-017", async () => {
        const page = await open();
        const {answers, t} = page;
        answers.otherSaves({phone: "0233333333"});
        await change(page);
        await waitFor(() => expect(isSaid(t.changedByOther)).toBe(true));
        expectNeverSaved(t);
        expectTextStays(page);
        expect(answers.profile()).toMatchObject({phone: "0233333333", address: WRITTEN.address});
        expect(answers.puts).toEqual([{operation: ID, phone: {value: OTHER_PHONE, seen: 1}, address: {value: OTHER_ADDRESS, seen: 1}}]);
    });
});

describe("a save that takes too long @area:access", () => {
    test("no answer in 10 seconds: we don't know, not failed and not saved @CLIN-022", async () => {
        const {user, answers, t, askToSave} = await renderProfile({profile: WRITTEN});
        await screen.findByRole("textbox", {name: t.phone});
        answers.how.save = "never";
        await write(user, t.phone, OTHER_PHONE);
        await press(user, within(await askToSave()).getByRole("button", {name: t.change}));
        await waitFor(() => expect(isSaid(t.unknown)).toBe(true), {timeout: 20_000});
        expect(isSaid(t.notSaved)).toBe(false);
        expectNeverSaved(t);
        expect(fieldOf(t.phone)).toHaveValue(OTHER_PHONE);
    });
});
