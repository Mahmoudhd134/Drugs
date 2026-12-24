import {describe, expect, test} from "vitest";
import {act, screen, waitFor, within} from "@testing-library/react";
import {http, HttpResponse} from "msw";
import {aClinicContext, aMe, api, installLayout, refreshSequence, server, sessionIn, startApp} from "../../../test";
import {clinicProfileServer, fieldOf, FULL_NAME, press, PROFILE_TEXTS, renderProfile, write, WRITTEN} from "../../../test/pages/clinicProfile.ts";
import {read, reads} from "../../../test/pages/foundation.tsx";
import {expectInOrder} from "../../../test/testUi.tsx";

// The page of the clinic's details, its fields and what it says: docs/features/foundation/tech.md.

const main = () => screen.getByRole("main");
const NEW_NAME = "مركز النور الطبي";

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
                http.get(api("/me"), () => HttpResponse.json(aMe({context: clinic}))),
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
