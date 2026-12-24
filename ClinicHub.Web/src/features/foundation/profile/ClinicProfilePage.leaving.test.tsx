import {describe, expect, test} from "vitest";
import {act, screen, waitFor, within} from "@testing-library/react";
import {http, HttpResponse} from "msw";
import {aClinicContext, aMe, api, contextsHandler, findToast, installLayout, networkError, refreshSequence, server, sessionIn, startApp} from "../../../test";
import {clinicProfileServer, fieldOf, MAY_EDIT, press, PROFILE_TEXTS, type ProfileTexts, renderProfile, write, WRITTEN} from "../../../test/pages/clinicProfile.ts";
import {read, reads} from "../../../test/pages/foundation.tsx";

// The page of the clinic's details before its values are there, and when it is left: docs/features/foundation/tech.md.

const NEW_PHONE = "01000000009";

describe.each(["ar", "en"] as const)("leaving the clinic's details (%s) @area:access", lang => {
    const open = async () => {
        const page = await renderProfile({lang, route: "/setup", profile: WRITTEN});
        await act(() => page.router!.navigate("/clinic-profile"));
        await screen.findByRole("textbox", {name: page.t.phone});
        return page;
    };
    type Page = Awaited<ReturnType<typeof open>>;
    /** The link back to the setup page, and the menu's: named the same. */
    const links = (t: ProfileTexts) => screen.getAllByRole("link", {name: reads(t.setup)});
    const WAYS: [way: string, leave: (page: Page) => Promise<void>][] = [
        ["the back button", ({user, t}) => press(user, links(t).find(link => !link.closest("nav"))!)],
        ["the menu", ({user, t}) => press(user, links(t).find(link => link.closest("nav"))!)],
        ["the browser's Back", ({router}) => act(() => router!.navigate(-1))],
    ];
    /** Whether the browser is asked to hold a tab that closes. */
    const holdsTheTab = () => !window.dispatchEvent(new Event("beforeunload", {cancelable: true}));

    test.each(WAYS)("text that isn't saved, by %s: they are asked first; staying keeps the text, leaving leaves @CLIN-024", async (_way, leave) => {
        const page = await open();
        const {user, answers, t, location} = page;
        await write(user, t.phone, NEW_PHONE);
        await leave(page);
        const question = await screen.findByRole("dialog", {name: t.leave});
        expect(within(question).getByText(reads(t.leaveText))).toBeVisible();
        await press(user, within(question).getByRole("button", {name: t.notNow}));
        await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
        expect(location().pathname).toBe("/clinic-profile");
        expect(fieldOf(t.phone)).toHaveValue(NEW_PHONE);

        await leave(page);
        await press(user, within(await screen.findByRole("dialog", {name: t.leave})).getByRole("button", {name: t.leaveAct}));
        await waitFor(() => expect(location().pathname).toBe("/setup"));
        expect(answers.puts).toEqual([]);
    });

    test.each(WAYS)("nothing typed, by %s: no question @CLIN-024", async (_way, leave) => {
        const page = await open();
        await leave(page);
        await waitFor(() => expect(page.location().pathname).toBe("/setup"));
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    test("the browser's Back with the window open closes the window alone; while it saves it closes nothing @CLIN-024", async () => {
        const {user, t, answers, askToSave, router, location} = await open();
        await write(user, t.phone, NEW_PHONE);
        await askToSave();
        await act(() => router!.navigate(-1));
        await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
        expect(location().pathname).toBe("/clinic-profile");
        expect(fieldOf(t.phone)).toHaveValue(NEW_PHONE);
        expect(answers.puts).toEqual([]);

        answers.how.save = "fails";
        const release = answers.holdSaves();
        await press(user, within(await askToSave()).getByRole("button", {name: t.change}));
        await waitFor(() => expect(answers.puts).toHaveLength(1));
        await act(() => router!.navigate(-1));
        release();
        // It failed: the window is still there to say so and to be pressed again
        const dialog = await screen.findByRole("dialog", {name: t.confirm});
        await waitFor(() => expect(within(dialog).getByText(text => t.notSaved.test(read(text)))).toBeVisible());
        expect(screen.queryByRole("dialog", {name: t.leave})).not.toBeInTheDocument();
        expect(location().pathname).toBe("/clinic-profile");
        answers.how.save = "saves";
        await press(user, within(dialog).getByRole("button", {name: t.change}));
        await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
        expect(answers.profile().phone).toBe(NEW_PHONE);
        expect(location().pathname).toBe("/clinic-profile");
    });

    test("a tab that closes is held only while there is text that isn't saved @CLIN-024", async () => {
        const {user, t, askToSave} = await open();
        expect(holdsTheTab()).toBe(false);
        await write(user, t.phone, NEW_PHONE);
        expect(holdsTheTab()).toBe(true);
        await press(user, within(await askToSave()).getByRole("button", {name: t.change}));
        await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
        await waitFor(() => expect(holdsTheTab(), "saved").toBe(false));
    });

    test("after a save they leave without a question @CLIN-024", async () => {
        const page = await open();
        const {user, t, askToSave, location} = page;
        await write(user, t.phone, NEW_PHONE);
        await press(user, within(await askToSave()).getByRole("button", {name: t.change}));
        await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
        await WAYS[0][1](page);
        await waitFor(() => expect(location().pathname).toBe("/setup"));
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    /** The page in the running app, for a person of two clinics; `item` of the person's menu ends at `goesTo`. */
    const openInApp = async () => {
        let permissions: readonly string[] = MAY_EDIT;
        let person = "Dr. Sara";
        installLayout();
        const t = PROFILE_TEXTS[lang];
        const clinics = [aClinicContext({clinicName: "Trial 1", isTrial: true}), aClinicContext({clinicId: 2, clinicName: "Clinic 2"})];
        const logouts: string[] = [];
        const answers = clinicProfileServer(WRITTEN);
        server.use(
            refreshSequence(sessionIn(clinics[0], clinics)).handler, contextsHandler(clinics),
            http.get(api("/me"), () => HttpResponse.json({...aMe({context: clinics[0], staff: {id: 1, fullName: person}}), permissions})),
            http.post(api("/auth/logout"), () => {
                logouts.push("logout");
                return new HttpResponse(null, {status: 204});
            }),
            http.get(api("/auth/otp/mode"), () => HttpResponse.json({mode: "Sms"})),
            ...answers.handlers,
        );
        const app = await startApp({route: "/clinic-profile", lang});
        await screen.findByRole("textbox", {name: t.phone});
        const choose = async (item: string) => {
            await press(app.user, screen.getByRole("button", {name: "Dr. Sara"}));
            await press(app.user, await screen.findByRole("menuitem", {name: item}));
        };
        /** The permission to edit is taken away; the app learns of it with its next question, and shows the person by this name from then on. */
        const takeAway = () => {
            permissions = MAY_EDIT.filter(permission => permission !== "clinic.details");
            person = "Dr. Sara Adel";
            return person;
        };
        return {...app, t, answers, logouts, choose, takeAway};
    };
    const OUT = [["logging out", "logout", "/login"], ["switching the clinic", "switchClinic", "/select-clinic"]] as const;

    test.each(OUT)("%s with text that isn't saved asks first; staying keeps the text and the session, leaving goes on and asks once @CLIN-024", async (_way, item, goesTo) => {
        const {user, path, t, answers, logouts, choose} = await openInApp();
        await write(user, t.phone, NEW_PHONE);
        await choose(t[item]);
        await press(user, within(await screen.findByRole("dialog", {name: t.leave})).getByRole("button", {name: t.notNow}));
        await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
        expect(logouts).toEqual([]);
        expect(path()).toBe("/clinic-profile");
        expect(fieldOf(t.phone)).toHaveValue(NEW_PHONE);

        await choose(t[item]);
        await press(user, within(await screen.findByRole("dialog", {name: t.leave})).getByRole("button", {name: t.leaveAct}));
        await waitFor(() => expect(path()).toBe(goesTo));
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        expect(logouts).toHaveLength(item === "logout" ? 1 : 0);
        expect(answers.puts).toEqual([]);
    });

    test("the permission is taken away while the form is open: the app learns of it by the refused save, and the form and the text stay @CLIN-023", async () => {
        const {user, t, answers, takeAway} = await openInApp();
        await write(user, t.phone, NEW_PHONE);
        const person = takeAway();
        answers.how.save = "notAllowed";
        await press(user, screen.getByRole("button", {name: t.save}));
        await press(user, within(await screen.findByRole("dialog", {name: t.confirm})).getByRole("button", {name: t.change}));
        await waitFor(() => expect(screen.getAllByText(reads(t.notAllowed)).length).toBeGreaterThan(0));
        await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
        expect(await screen.findByRole("button", {name: person}), "the app knows what they may do now").toBeVisible();
        expect(fieldOf(t.phone)).toHaveValue(NEW_PHONE);
        expect(screen.getByRole("button", {name: t.save})).toBeInTheDocument();
    });

    test("a logout that fails, after they chose to leave: they are still here with their text, and the next link asks again @CLIN-024", async () => {
        const {user, path, t, choose} = await openInApp();
        server.use(http.post(api("/auth/logout"), () => networkError()));
        await write(user, t.phone, NEW_PHONE);
        await choose(t.logout);
        await press(user, within(await screen.findByRole("dialog", {name: t.leave})).getByRole("button", {name: t.leaveAct}));
        expect(await findToast()).toBe(t.noServer);
        await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
        expect(path()).toBe("/clinic-profile");
        expect(fieldOf(t.phone)).toHaveValue(NEW_PHONE);

        await press(user, links(t).find(link => !link.closest("nav"))!);
        await waitFor(() => expect(screen.queryAllByRole("dialog", {name: t.leave}), "the next link asks again").toHaveLength(1), {timeout: 5000});
        expect(path()).toBe("/clinic-profile");
        expect(fieldOf(t.phone)).toHaveValue(NEW_PHONE);
    });

    test.each(OUT)("%s with nothing typed asks nothing @CLIN-024", async (_way, item, goesTo) => {
        const {path, t, choose} = await openInApp();
        await choose(t[item]);
        await waitFor(() => expect(path()).toBe(goesTo));
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
});

describe.each(["ar", "en"] as const)("the clinic's details before they are there (%s) @area:access", lang => {
    const main = () => screen.getByRole("main");
    const expectNoFields = (t: { save: string }) => {
        expect(screen.queryAllByRole("textbox")).toEqual([]);
        expect(screen.queryByRole("button", {name: t.save})).not.toBeInTheDocument();
    };

    test("slow: placeholders and after a while «loading», never fields to fill; then the values @CLIN-025", async () => {
        const answers = clinicProfileServer(WRITTEN);
        const release = answers.hold();
        const {t} = await renderProfile({lang, answers});
        expectNoFields(t);
        const blocks = () => [...main().querySelectorAll("div[aria-hidden=true]")].filter(({textContent}) => read(textContent) === "");
        await waitFor(() => expect(blocks().length, "placeholders").toBeGreaterThan(0));
        await waitFor(() => expect([...main().querySelectorAll("*")].some(element => read(element.textContent) === t.loading)).toBe(true));
        expectNoFields(t);
        expect(within(main()).queryByRole("button", {name: t.tryAgain})).not.toBeInTheDocument();
        release();
        await screen.findByRole("textbox", {name: t.phone});
        expect([fieldOf(t.shortName), fieldOf(t.phone), fieldOf(t.address)].map(({value}) => value)).toEqual([WRITTEN.shortName, WRITTEN.phone, WRITTEN.address]);
    });

    test("failed: the error block with «try again», never empty fields; asked again the values come @CLIN-025", async () => {
        const answers = clinicProfileServer(WRITTEN);
        answers.how.read = "fails";
        const {user, t} = await renderProfile({lang, answers});
        const again = await within(main()).findByRole("button", {name: t.tryAgain});
        expect(within(main()).getByText(text => t.notShown.test(read(text)))).toBeVisible();
        expectNoFields(t);
        answers.how.read = "gives";
        await press(user, again);
        await screen.findByRole("textbox", {name: t.phone});
        expect(fieldOf(t.phone)).toHaveValue(WRITTEN.phone);
        expect(within(main()).queryByRole("button", {name: t.tryAgain})).not.toBeInTheDocument();
    });

    test("asked again: while it asks and when it fails again the block, its button and the focus stay; when the values come the focus goes to the heading @CLIN-025 @PART-298", async () => {
        const answers = clinicProfileServer(WRITTEN);
        answers.how.read = "fails";
        const {user, t} = await renderProfile({lang, answers});
        const again = await within(main()).findByRole("button", {name: t.tryAgain});
        const expectStays = (when: string) => {
            expect(within(main()).queryByRole("button", {name: t.tryAgain}), `the same button ${when}`).toBe(again);
            expect(again, `the focus ${when}`).toHaveFocus();
            expect(within(main()).getByText(text => t.notShown.test(read(text)))).toBeVisible();
            expectNoFields(t);
        };

        let release = answers.hold();
        await press(user, again);
        await waitFor(() => expect(answers.reads(), "it asks").toBe(2));
        expectStays("while it asks");
        release();
        await waitFor(() => expect(again).not.toHaveAttribute("aria-busy", "true"));
        expectStays("after it failed again");

        answers.how.read = "gives";
        release = answers.hold();
        await press(user, again);
        await waitFor(() => expect(answers.reads()).toBe(3));
        expectStays("while it asks once more");
        release();
        await screen.findByRole("textbox", {name: t.phone});
        await waitFor(() => expect(screen.getByRole("heading", {level: 1, name: t.page})).toHaveFocus());
        expect(within(main()).queryByRole("button", {name: t.tryAgain})).not.toBeInTheDocument();
    });
});
