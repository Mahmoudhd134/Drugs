import {describe, expect, test} from "vitest";
import {act, screen, waitFor, within} from "@testing-library/react";
import {http, HttpResponse} from "msw";
import {aClinicContext, aMe, api, installLayout, refreshSequence, server, sessionIn, startApp} from "../../../test";
import {clinicProfileServer, fieldOf, FULL_NAME, MAY_EDIT, press, PROFILE_TEXTS, renderProfile, write, WRITTEN} from "../../../test/pages/clinicProfile.ts";
import {read, reads} from "../../../test/pages/foundation.tsx";
import {expectInOrder} from "../../../test/testUi.tsx";

// The page of the clinic's details, its fields and what it says: docs/features/foundation/tech.md.

const main = () => screen.getByRole("main");
const NEW_NAME = "مركز النور الطبي";
/** For what the page says by itself, without asking the server. */
const SOON = {timeout: 5000};
/** What the server refuses in a name: control characters, line ends and the marks that turn a text round, the first and last of each. */
const REFUSED = ["\u0001", "\t", "\u001F", "\u007F", "\u0085", "\u009F", "\u2028", "\u2029", "\u202A", "\u202E", "\u2066", "\u2069"];
/** Marks that only say which way a word beside them reads. */
const ALLOWED = ["\u200E", "\u200F"];
const codeOf = (mark: string) => `U+${mark.charCodeAt(0).toString(16).toUpperCase().padStart(4, "0")}`;

describe.each(["ar", "en"] as const)("the clinic's details (%s) @area:access", lang => {
    const texts = PROFILE_TEXTS[lang];

    test("a new clinic: the short name is empty with its two sentences beside it, and the full name isn't suggested @CLIN-006", async () => {
        const {t} = await renderProfile({lang});
        await screen.findByRole("textbox", {name: t.shortName});
        const field = fieldOf(t.shortName);
        expect(field).toHaveValue("");
        expect(field).toHaveAccessibleDescription(expect.stringContaining(t.shortNameHelp));
        expect(within(main()).getByText(reads(t.shortNameHelp))).toBeVisible();
        expect(field.placeholder).toBe("");
        // The full name is there to read, and nowhere to choose
        expect(within(main()).getAllByText(reads(FULL_NAME))).toHaveLength(1);
        expect(within(main()).queryAllByRole("button").map(button => read(button.textContent)).filter(words => words.includes("النور"))).toEqual([]);
        expect([fieldOf(t.phone), fieldOf(t.address)].map(({value}) => value)).toEqual(["", ""]);
    });

    test.each([
        ["shortName", "a short name of 30 letters", "ن".repeat(30), "ن".repeat(31), "shortNameTooLong"],
        ["address", "an address of 120 letters", "ش".repeat(120), "ش".repeat(121), "addressTooLong"],
    ] as const)("%s: %s is saved; one letter more is refused at the field, nothing is saved and the text stays @CLIN-007 @CLIN-008", async (field, _what, longest, tooLong, sentence) => {
        const {user, answers, t, askToSave} = await renderProfile({lang, profile: WRITTEN});
        await screen.findByRole("textbox", {name: t[field]});
        await write(user, t[field], tooLong);
        await press(user, screen.getByRole("button", {name: t.save}));
        await waitFor(() => expect(fieldOf(t[field])).toHaveAccessibleDescription(expect.stringContaining(t[sentence])));
        expect(fieldOf(t[field])).toBeInvalid();
        expect(fieldOf(t[field])).toHaveValue(tooLong);
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        expect(answers.puts).toEqual([]);

        await write(user, t[field], longest);
        await press(user, within(await askToSave()).getByRole("button", {name: t.change}));
        await waitFor(() => expect(answers.profile()[field]).toBe(longest));
        expect(fieldOf(t[field])).not.toHaveAccessibleDescription(expect.stringContaining(t[sentence]));
    });

    test.each(["shortName", "address"] as const)("%s pasted with a line end, a control character or a mark that turns the text round is refused at the field before any window opens; without it the window opens @CLIN-045", async field => {
        const {user, answers, t, askToSave} = await renderProfile({lang, profile: WRITTEN});
        await screen.findByRole("textbox", {name: t[field]});
        for (const mark of REFUSED) {
            const what = `${codeOf(mark)} in the ${field}`;
            const pasted = `النور${mark}الطبي`;
            await write(user, t[field], pasted);
            expect(fieldOf(t[field]), `${what} came into the field`).toHaveValue(pasted);
            await press(user, screen.getByRole("button", {name: t.save}));
            await waitFor(() => expect(fieldOf(t[field]), what).toHaveAccessibleDescription(expect.stringContaining(t.invalidText)), SOON);
            expect(fieldOf(t[field]), what).toBeInvalid();
            expect(screen.queryByRole("dialog"), what).not.toBeInTheDocument();
        }
        expect(answers.puts).toEqual([]);

        await write(user, t[field], "النور الطبي");
        await askToSave();
        expect(fieldOf(t[field])).not.toHaveAccessibleDescription(expect.stringContaining(t.invalidText));
    });

    test.each(["shortName", "address"] as const)("%s with a mark that only says which way a word reads is saved as it was pasted @CLIN-045", async field => {
        const {user, answers, t, askToSave} = await renderProfile({lang, profile: WRITTEN});
        await screen.findByRole("textbox", {name: t[field]});
        const pasted = `النور${ALLOWED.join(" Eye ")}الطبي`;
        await write(user, t[field], pasted);
        await press(user, within(await askToSave()).getByRole("button", {name: t.change}));
        await waitFor(() => expect(answers.profile()[field]).toBe(pasted));
        expect(fieldOf(t[field])).not.toBeInvalid();
    });

    test.each([["shortName", "address"], ["address", "shortName"]] as const)("the server refuses the characters of %s: it says so at that field alone, and the text stays @CLIN-045", async (field, other) => {
        const {user, answers, t, askToSave} = await renderProfile({lang, profile: WRITTEN});
        await screen.findByRole("textbox", {name: t[field]});
        const typed = {[field]: "نص جديد", [other]: "نص آخر"};
        await write(user, t[field], typed[field]);
        await write(user, t[other], typed[other]);
        answers.how.save = {refuses: [{code: "invalidText", field}]};
        await press(user, within(await askToSave()).getByRole("button", {name: t.change}));
        await waitFor(() => expect(fieldOf(t[field])).toHaveAccessibleDescription(expect.stringContaining(t.invalidText)), SOON);
        expect(fieldOf(t[field])).toBeInvalid();
        expect(fieldOf(t[other])).not.toBeInvalid();
        await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
        expect([fieldOf(t[field]).value, fieldOf(t[other]).value]).toEqual([typed[field], typed[other]]);
    });

    const COUNTS = lang === "ar"
        ? ["حقل واحد يحتاج تصحيحًا", "حقلان يحتاجان تصحيحًا", "3 حقول تحتاج تصحيحًا"]
        : ["1 field needs fixing", "2 fields need fixing", "3 fields need fixing"];
    /** What a reader hears with the button or from the page beside it. */
    const saidAtSave = (name: string) => {
        const button = screen.getByRole("button", {name});
        const described = (button.getAttribute("aria-describedby") ?? "").split(" ").map(id => document.getElementById(id));
        return [...described, ...screen.queryAllByRole("status"), ...screen.queryAllByRole("alert")].map(element => read(element?.textContent));
    };

    test.each([[1, ["address"]], [2, ["phone", "address"]], [3, ["shortName", "phone", "address"]]] as const)("%i wrong and «save»: the focus goes to the first, and at the button it is said how many @CLIN-047", async (count, wrong) => {
        const {user, answers, t} = await renderProfile({lang, profile: WRITTEN});
        await screen.findByRole("textbox", {name: t.shortName});
        const bad = {shortName: "ن".repeat(31), phone: "1999", address: "ش".repeat(121)};
        for (const field of wrong) await write(user, t[field], bad[field]);
        await press(user, screen.getByRole("button", {name: t.save}));
        await waitFor(() => expect(fieldOf(t[wrong[0]])).toHaveFocus());
        for (const field of ["shortName", "phone", "address"] as const) expect(fieldOf(t[field]).getAttribute("aria-invalid") === "true", field).toBe(wrong.some(one => one === field));
        await waitFor(() => expect(saidAtSave(t.save)).toEqual(expect.arrayContaining([expect.stringContaining(COUNTS[count - 1])])), SOON);
        expect(answers.puts).toEqual([]);
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    /** What stands after each of these words on the page, up to the next one. */
    const textAfter = (...labels: string[]) => {
        const words = read(main().textContent);
        const starts = labels.reduce<number[]>((found, label) => [...found, words.indexOf(label, found[found.length - 1] ?? 0)], []);
        expect(starts.every(start => start >= 0), `the names in: ${words}`).toBe(true);
        return labels.map((label, i) => words.slice(starts[i] + label.length, starts[i + 1]));
    };
    const SEES_ONLY = ["patients.list", "bookings.dayList"] as const;

    test("who may not edit them reads the four as text, a missing one as «—»: no field, no «save» and no window @CLIN-046", async () => {
        const {t} = await renderProfile({lang, profile: {...WRITTEN, address: null}, permissions: SEES_ONLY});
        await waitFor(() => expect(read(main().textContent)).toContain(t.address));
        expect(screen.queryAllByRole("textbox"), "no field").toEqual([]);
        const [name, shortName, phone, address] = textAfter(t.fullName, t.shortName, t.phone, t.address);
        expect(name).toContain(FULL_NAME);
        expect(shortName).toContain(WRITTEN.shortName);
        expect(phone).toContain(WRITTEN.phone);
        expect(address).toContain("—");
        for (const written of [name, shortName, phone]) expect(written).not.toContain("—");
        expect(screen.queryByRole("button", {name: t.save})).not.toBeInTheDocument();
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    test("who may edit them has the three fields and «save» @CLIN-046", async () => {
        const {t} = await renderProfile({lang, profile: WRITTEN, permissions: [...SEES_ONLY, "clinic.details"]});
        await screen.findByRole("textbox", {name: t.shortName});
        expect(screen.getAllByRole<HTMLInputElement>("textbox").map(({value}) => value)).toEqual([WRITTEN.shortName, WRITTEN.phone, WRITTEN.address]);
        expect(screen.getByRole("button", {name: t.save})).toBeInTheDocument();
    });

    test.each([
        ["5 digits", "19999", "19999"], ["15 digits", "123456789012345", "123456789012345"], ["Arabic digits", "٠١٠٠٠٠٠٠٠٠٩", "01000000009"],
    ])("a phone of %s is saved, with 0 to 9 @CLIN-009", async (_what, typed, saved) => {
        const {user, answers, t, askToSave} = await renderProfile({lang, profile: WRITTEN});
        await screen.findByRole("textbox", {name: t.phone});
        await write(user, t.phone, typed);
        await press(user, within(await askToSave()).getByRole("button", {name: t.change}));
        await waitFor(() => expect(answers.profile().phone).toBe(saved));
        await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
        expect(fieldOf(t.phone)).toHaveValue(saved);
    });

    test.each([
        ["4 digits", "1999"], ["16 digits", "1234567890123456"], ["a word", "الرقم"], ["a number with a word", "الرقم 01000000009"], ["a number with a letter in it", "0100000000a"],
    ])("a phone of %s is refused at the field, nothing is saved and what was typed stays @CLIN-009", async (_what, typed) => {
        const {user, answers, t} = await renderProfile({lang, profile: WRITTEN});
        await screen.findByRole("textbox", {name: t.phone});
        await write(user, t.phone, typed);
        await press(user, screen.getByRole("button", {name: t.save}));
        await waitFor(() => expect(fieldOf(t.phone)).toHaveAccessibleDescription(expect.stringContaining(t.phoneInvalid)));
        expect(fieldOf(t.phone)).toBeInvalid();
        expect(fieldOf(t.phone)).toHaveValue(typed);
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        expect(answers.puts).toEqual([]);
        expect(answers.profile().phone).toBe(WRITTEN.phone);
    });

    test("the full name is text and no field; one that the platform changed is there when the page is opened again @CLIN-014", async () => {
        const {answers, t, queryClient} = await renderProfile({lang, profile: WRITTEN});
        await screen.findByRole("textbox", {name: t.shortName});
        expect(within(main()).getByText(reads(FULL_NAME))).toBeVisible();
        expect(within(main()).getAllByRole<HTMLInputElement>("textbox").map(({value}) => value)).toEqual([WRITTEN.shortName, WRITTEN.phone, WRITTEN.address]);

        answers.rename(NEW_NAME);
        await act(() => queryClient.invalidateQueries());
        expect(await within(main()).findByText(reads(NEW_NAME))).toBeVisible();
        expect(within(main()).queryByText(reads(FULL_NAME))).not.toBeInTheDocument();
    });

    test("under the fields stands where they are shown; no currency, no word for a place, nothing about the queue's order @CLIN-026", async () => {
        const {t} = await renderProfile({lang, profile: WRITTEN});
        await screen.findByRole("textbox", {name: t.shortName});
        const sentence = within(main()).getByText(reads(t.whereShown));
        expect(sentence).toBeVisible();
        expectInOrder(fieldOf(t.shortName), fieldOf(t.phone), fieldOf(t.address), sentence);
        const words = read(main().textContent);
        expect(words).toContain(t.address);
        expect(words).not.toMatch(/جنيه|ج\.م|عملة|EGP|pound|currency/i);
        expect(words).not.toMatch(/مكان|فرع|\bplaces?\b|\bbranch/i);
        expect(words).not.toMatch(/الدور|المستعجل|queue|urgent/i);
        expect(within(main()).queryAllByRole("combobox")).toEqual([]);
    });

    test("the full name on the page and in the bar, before and after the platform changed it @CLIN-014", async () => {
        installLayout();
        const open = async (name: string) => {
            const clinic = aClinicContext({clinicName: name, isTrial: true});
            server.use(
                refreshSequence(sessionIn(clinic)).handler,
                http.get(api("/me"), () => HttpResponse.json({...aMe({context: clinic}), permissions: MAY_EDIT})),
                ...clinicProfileServer({...WRITTEN, name}).handlers,
            );
            const app = await startApp({route: "/clinic-profile", lang});
            await screen.findByRole("textbox", {name: texts.shortName});
            expect(within(main()).getByText(reads(name))).toBeVisible();
            expect(within(screen.getByRole("banner")).getByText(reads(name))).toBeInTheDocument();
            return app;
        };
        const {unmount} = await open(FULL_NAME);
        unmount();
        await open(NEW_NAME);
        expect(screen.queryByText(reads(FULL_NAME))).not.toBeInTheDocument();
    });
});
