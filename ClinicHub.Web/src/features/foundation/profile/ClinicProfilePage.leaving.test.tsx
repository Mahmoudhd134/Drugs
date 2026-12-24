import {describe, expect, test} from "vitest";
import {act, screen, waitFor, within} from "@testing-library/react";
import {http, HttpResponse} from "msw";
import {aClinicContext, aMe, api, contextsHandler, installLayout, refreshSequence, server, sessionIn, startApp} from "../../../test";
import {clinicProfileServer, fieldOf, press, PROFILE_TEXTS, renderProfile, write, WRITTEN} from "../../../test/pages/clinicProfile.ts";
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
    const links = (t: Page["t"]) => screen.getAllByRole("link", {name: reads(t.setup)});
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
        installLayout();
        const t = PROFILE_TEXTS[lang];
        const clinics = [aClinicContext({clinicName: "Trial 1", isTrial: true}), aClinicContext({clinicId: 2, clinicName: "Clinic 2"})];
        const logouts: string[] = [];
        const answers = clinicProfileServer(WRITTEN);
        server.use(
            refreshSequence(sessionIn(clinics[0], clinics)).handler, contextsHandler(clinics),
            http.get(api("/me"), () => HttpResponse.json(aMe({context: clinics[0]}))),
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
        return {...app, t, answers, logouts, choose};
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
});
