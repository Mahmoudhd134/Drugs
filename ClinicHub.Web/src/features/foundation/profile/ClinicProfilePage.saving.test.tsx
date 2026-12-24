import {afterEach, describe, expect, test} from "vitest";
import {screen, waitFor, within} from "@testing-library/react";
import {connect, fieldOf, press, type ProfileTexts, renderProfile, write, WRITTEN} from "../../../test/pages/clinicProfile.ts";
import {read, reads} from "../../../test/pages/foundation.tsx";
import type {ClinicProfile} from "./api.ts";

// Saving the clinic's details, and what the page says when it wasn't done: docs/features/foundation/tech.md, what an act answers:
// docs/design/ui-parts.md "For all parts". A save that takes too long: e2e/foundation/clinic-profile.spec.ts.

const ID = expect.stringMatching(/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i);
const [OTHER_PHONE, OTHER_ADDRESS] = ["01000000009", "20 شارع البحر"];

const isSaid = (sentence: string | RegExp) => screen.queryAllByText(text => typeof sentence === "string" ? read(text) === sentence : sentence.test(read(text))).length > 0;
const expectNeverSaved = (t: ProfileTexts) => expect(isSaid(t.saved), "it doesn't say that it was saved").toBe(false);
const valuesOf = (dialog: HTMLElement) => within(dialog).getAllByRole("definition").map(value => read(value.textContent));
/** The same, a number without the spaces between its groups. */
const digitsOf = (dialog: HTMLElement) => valuesOf(dialog).map(value => /^[\d ]+$/.test(value) ? value.replace(/ /g, "") : value);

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
        expect(digitsOf(dialog)).toEqual([WRITTEN.phone, OTHER_PHONE]);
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
        expect(digitsOf(await askToSave())).toEqual([WRITTEN.phone, OTHER_PHONE]);
    });

    test("a mobile stands in the window in three groups, before and after, and is sent without spaces @CLIN-019", async () => {
        const {user, answers, t, askToSave} = await open({...WRITTEN, phone: "01000000099"});
        await write(user, t.phone, OTHER_PHONE);
        const dialog = await askToSave();
        expect(valuesOf(dialog)).toEqual(["0100 000 0099", "0100 000 0009"]);
        await press(user, within(dialog).getByRole("button", {name: t.change}));
        await waitFor(() => expect(isSaid(t.saved)).toBe(true));
        expect(answers.puts).toEqual([{operation: ID, phone: {value: OTHER_PHONE, seen: 1}}]);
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

    describe("a save that got no answer, and «save» again without «check now»", () => {
        const CORRECTED = "01000000088";
        /** A clinic with nothing written, whose new phone was sent and never answered. */
        const loseTheAnswer = async (end: "lostSaved" | "lostUnsaved") => {
            const page = await open({});
            const {user, answers, t} = page;
            answers.how.save = end;
            await write(user, t.phone, OTHER_PHONE);
            await press(user, within(await page.askToSave()).getByRole("button", {name: t.change}));
            await waitFor(() => expect(isSaid(t.unknown)).toBe(true));
            await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
            answers.how.save = "saves";
            return page;
        };
        /** Presses «save»; the page's first question is whether the unanswered one was saved. */
        const pressSave = async ({user, answers, t}: Awaited<ReturnType<typeof open>>) => {
            const before = answers.checks.length;
            await press(user, screen.getByRole("button", {name: t.save}));
            await waitFor(() => expect(answers.checks.slice(before), "it asks whether that was saved").toEqual([answers.puts[0].operation]), {timeout: 5000});
        };
        const findWindow = ({t}: { t: ProfileTexts }) => screen.findByRole("dialog", {name: t.confirm});
        const EDITS = [
            ["the same value corrected", "phone", CORRECTED, {phone: CORRECTED, address: null}],
            ["another field filled in", "address", OTHER_ADDRESS, {phone: OTHER_PHONE, address: OTHER_ADDRESS}],
        ] as const;

        test.each(EDITS)("it was saved, %s: the page finds that out first, the window starts from what is saved now, and the save succeeds @CLIN-044", async (_what, field, value, saved) => {
            const page = await loseTheAnswer("lostSaved");
            const {user, answers, t} = page;
            await write(user, t[field], value);
            const release = answers.holdChecks();
            await pressSave(page);
            expect(screen.queryByRole("dialog"), "no window before the answer").not.toBeInTheDocument();
            release();

            const dialog = await findWindow(page);
            expect(digitsOf(dialog)).toEqual(field === "phone" ? [OTHER_PHONE, CORRECTED] : [t.nothing, OTHER_ADDRESS]);
            await press(user, within(dialog).getByRole("button", {name: t.change}));
            await waitFor(() => expect(isSaid(t.saved)).toBe(true));
            expect(isSaid(t.changedByOther)).toBe(false);
            expect(answers.puts).toHaveLength(2);
            expect(answers.puts[1]).toEqual({operation: ID, [field]: {value, seen: field === "phone" ? 1 : 0}});
            expect(answers.puts[1].operation, "other values, another id").not.toBe(answers.puts[0].operation);
            expect(answers.profile()).toMatchObject(saved);
        });

        test.each(EDITS)("it wasn't saved, %s: the page finds that out first, the window has all of it from the old value, and the save succeeds @CLIN-044", async (_what, field, value, saved) => {
            const page = await loseTheAnswer("lostUnsaved");
            const {user, answers, t} = page;
            await write(user, t[field], value);
            await pressSave(page);
            const dialog = await findWindow(page);
            expect(digitsOf(dialog)).toEqual(field === "phone" ? [t.nothing, CORRECTED] : [t.nothing, OTHER_PHONE, t.nothing, OTHER_ADDRESS]);
            await press(user, within(dialog).getByRole("button", {name: t.change}));
            await waitFor(() => expect(isSaid(t.saved)).toBe(true));
            expect(answers.puts).toHaveLength(2);
            expect(answers.puts[1].operation, "other values, another id").not.toBe(answers.puts[0].operation);
            expect(answers.profile()).toMatchObject(saved);
        });

        test("it wasn't saved, the same values: they go again under the same id @CLIN-018 @CLIN-022 @CLIN-044", async () => {
            const page = await loseTheAnswer("lostUnsaved");
            const {user, answers, t} = page;
            await pressSave(page);
            const dialog = await findWindow(page);
            expect(digitsOf(dialog)).toEqual([t.nothing, OTHER_PHONE]);
            await press(user, within(dialog).getByRole("button", {name: t.change}));
            await waitFor(() => expect(isSaid(t.saved)).toBe(true));
            expect(answers.puts).toHaveLength(2);
            expect(answers.puts[1].operation).toBe(answers.puts[0].operation);
            expect(answers.profile()).toMatchObject({phone: OTHER_PHONE, numbers: {phone: 1}});
        });

        test("«check now» tells that it wasn't saved: the same values go again under the same id, others under a new one @CLIN-018 @CLIN-022", async () => {
            const page = await loseTheAnswer("lostUnsaved");
            const {user, answers, t} = page;
            const saveNow = async () => press(user, within(await page.askToSave()).getByRole("button", {name: t.change}));
            await press(user, screen.getByRole("button", {name: t.check}));
            await waitFor(() => expect(isSaid(t.notSaved)).toBe(true));
            await saveNow();
            await waitFor(() => expect(isSaid(t.saved)).toBe(true));
            await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
            await write(user, t.phone, CORRECTED);
            await saveNow();
            await waitFor(() => expect(answers.profile()).toMatchObject({phone: CORRECTED, numbers: {phone: 2}}));
            const [first, second, third] = answers.puts.map(({operation}) => operation);
            expect(second, "the same values, the same id").toBe(first);
            expect(third, "other values, another id").not.toBe(first);
            expect(answers.puts).toHaveLength(3);
        });

        test("«check now» tells that it wasn't saved: «try again» beside that asks about what is typed by then, and from what is saved then, had the lost one still arrived @CLIN-022 @CLIN-044", async () => {
            const page = await loseTheAnswer("lostUnsaved");
            const {user, answers, t} = page;
            await press(user, screen.getByRole("button", {name: t.check}));
            await waitFor(() => expect(isSaid(t.notSaved)).toBe(true));
            await write(user, t.phone, CORRECTED);
            answers.arrivesLate();
            await press(user, screen.getByRole("button", {name: t.tryAgain}));
            const dialog = await findWindow(page);
            expect(digitsOf(dialog)).toEqual([OTHER_PHONE, CORRECTED]);
            expect(answers.puts, "nothing is sent before they agree").toHaveLength(1);
            await press(user, within(dialog).getByRole("button", {name: t.change}));
            await waitFor(() => expect(answers.profile()).toMatchObject({phone: CORRECTED, numbers: {phone: 2}}));
        });

        test("it was saved and nothing else is changed: no window, the page says that it is saved, and nothing is sent again @CLIN-022 @CLIN-044", async () => {
            const page = await loseTheAnswer("lostSaved");
            const {answers, t} = page;
            await pressSave(page);
            await waitFor(() => expect(isSaid(t.saved)).toBe(true));
            await waitFor(() => expect(isSaid(t.unknown)).toBe(false));
            expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
            expect(answers.checks).toEqual([answers.puts[0].operation]);
            expect(answers.puts).toHaveLength(1);
            expect(fieldOf(t.phone)).toHaveValue(OTHER_PHONE);
        });

        test("the text put back as it was: «save» can still be pressed; it was saved, so the window goes from that to nothing @CLIN-044", async () => {
            const page = await loseTheAnswer("lostSaved");
            const {user, t} = page;
            await write(user, t.phone, "");
            await pressSave(page);
            const dialog = await findWindow(page);
            expect(digitsOf(dialog)).toEqual([OTHER_PHONE, t.nothing]);
        });

        test("it wasn't saved and the text is put back as it was: the page says that it wasn't, and there is nothing left to save @CLIN-044", async () => {
            const page = await loseTheAnswer("lostUnsaved");
            const {user, answers, t} = page;
            await write(user, t.phone, "");
            await pressSave(page);
            await waitFor(() => expect(isSaid(t.notSaved)).toBe(true));
            expect(isSaid(t.unknown)).toBe(false);
            await press(user, screen.getByRole("button", {name: t.save}));
            expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
            expect([answers.puts.length, answers.checks.length], "it is settled").toEqual([1, 1]);
        });

        test("something wrong is typed while the page asks: no window opens, and the field says it @CLIN-020 @CLIN-044", async () => {
            const page = await loseTheAnswer("lostSaved");
            const {user, answers, t} = page;
            await write(user, t.address, OTHER_ADDRESS);
            const release = answers.holdChecks();
            await pressSave(page);
            await write(user, t.address, "ش".repeat(121));
            release();
            await waitFor(() => expect(fieldOf(t.address)).toBeInvalid());
            await waitFor(() => expect(fieldOf(t.address)).toHaveFocus());
            expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
            expect(answers.puts).toHaveLength(1);
        });

        test("«check now» gets no answer either: we still don't know, and it can be asked again @CLIN-022", async () => {
            const page = await loseTheAnswer("lostSaved");
            const {user, answers, t} = page;
            answers.how.check = "fails";
            await press(user, screen.getByRole("button", {name: t.check}));
            await waitFor(() => expect(answers.checks).toHaveLength(1));
            await waitFor(() => expect(screen.getByRole("button", {name: t.check})).not.toHaveAttribute("aria-busy", "true"));
            expect(isSaid(t.unknown)).toBe(true);
            expectNeverSaved(t);
            expect(isSaid(t.notSaved)).toBe(false);
            answers.how.check = "gives";
            await press(user, screen.getByRole("button", {name: t.check}));
            await waitFor(() => expect(isSaid(t.saved)).toBe(true));
        });

        test.each([["the same values", OTHER_PHONE], ["other values", CORRECTED]])("the question gets no answer either, %s: no window, nothing is sent, and the page still says that we don't know; once it is answered the window opens @CLIN-044", async (_what, phone) => {
            const page = await loseTheAnswer("lostUnsaved");
            const {user, answers, t} = page;
            answers.how.check = "fails";
            if (phone !== OTHER_PHONE) await write(user, t.phone, phone);
            const release = answers.holdChecks();
            await pressSave(page);
            expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
            release();
            // The button works until the question has failed
            await waitFor(() => expect(screen.getByRole("button", {name: t.save})).not.toHaveAttribute("aria-busy", "true"));
            await waitFor(() => expect(isSaid(t.unknown)).toBe(true));
            expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
            expect(answers.puts).toHaveLength(1);
            expect(isSaid(t.notSaved)).toBe(false);
            expectNeverSaved(t);
            expect(screen.getByRole("button", {name: t.check})).toBeVisible();
            expect(fieldOf(t.phone)).toHaveValue(phone);

            answers.how.check = "gives";
            await pressSave(page);
            expect(digitsOf(await findWindow(page))).toEqual([t.nothing, phone]);
        });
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
