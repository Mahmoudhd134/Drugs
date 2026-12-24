import {beforeEach, describe, expect, test, vi} from "vitest";
import {act, fireEvent, screen, waitFor, within} from "@testing-library/react";
import {http, HttpResponse} from "msw";
import {api, breakStorage, problem, server} from "../../../test";
import {CHANGED, clinicRoot, lookOf, saysChanged} from "../../../test/pages/clinicLook.ts";
import {read, reads, renderFoundation, SETUP_TEXTS} from "../../../test/pages/foundation.tsx";
import {listen, stopClock} from "../../../test/testUi.tsx";
import i18n from "../../../i18n";
import type {LanguageCode} from "../../../i18n/languages.ts";
import type {ChosenLook} from "../contract/chosenLook.ts";
import type {PartPage} from "../contract/partPage.ts";
import type {LookSource} from "./useAppliedLook.ts";

// A clinic's look in its frame: docs/features/foundation/tech.md "The look", docs/design/ui-parts.md "The clinic's mark".
// What only a browser shows (colours on the screen, sizes, places): e2e/foundation/clinic-look.spec.ts, e2e/ui-parts/clinic-look.spec.ts.

const NAME = "عيادة النور";
const NASIM = {theme: "nasim", colour: null};
const NABD = {theme: "nabd", colour: null};
const RED = {theme: "nasim", colour: "#c8102e"};

/** An example module's screen with a form, and two more to go on to. */
const PAGES: readonly PartPage[] = [
    {part: "services", path: "/services", element: <label>Note<input/></label>},
    {part: "forms", path: "/forms", element: <p>Second screen</p>},
    {part: "printouts", path: "/printouts", element: <p>Third screen</p>},
];

/** The answers of a session in a clinic with this look. */
const says = (look?: ChosenLook): Pick<LookSource, "answers"> => ({answers: [{type: "clinic", look}]});

const open = async ({lang = "ar", look, ...source}: { lang?: LanguageCode; look?: ChosenLook } & Partial<LookSource> = {}) => {
    const shown = await renderFoundation({lang, route: "/services", pages: PAGES, source: {clinicName: NAME, ...says(look), ...source}});
    return {
        ...shown,
        go: async (path: string, options?: { replace: boolean }) => act(async () => {
            await shown.router!.navigate(path, options);
        }),
    };
};
const sentences = () => saysChanged().map(({textContent}) => read(textContent));
const bar = () => within(screen.getByRole("banner"));

describe("a trial clinic's look @area:ux", () => {
    test("no look chosen: ours in its own colour, the letter beside the name, and the setup page misses nothing @LOOK-050", async () => {
        const {user, go} = await open();
        expect(lookOf()).toEqual(NASIM);
        expect(bar().getByText("ن", {exact: true})).toBeInTheDocument();
        expect(bar().getByText(reads(NAME))).toBeInTheDocument();
        expect(screen.getByRole("banner").querySelector("img")).toBeNull();

        await go("/setup");
        await user.click(await screen.findByRole("button", {name: SETUP_TEXTS.ar.moreOptions}));
        const line = within(screen.getByRole("main")).getAllByRole("listitem").find(item => read(item.textContent).startsWith("شكل العيادة"));
        expect(read(line?.textContent), "nothing beside the line's name").toBe("شكل العيادة");
        expect(sentences()).toEqual([]);
    });

    test.each([
        ["a theme", {theme: "nabd"}, NABD],
        ["a theme and a colour", {theme: "nabd", color: "#C8102E"}, {theme: "nabd", colour: "#c8102e"}],
        ["a theme this version doesn't know", {theme: "example", color: "#C8102E"}, RED],
    ])("%s, from the first drawing, inside its root alone @LOOK-094", async (_what, look, expected) => {
        await open({look});
        expect(lookOf()).toEqual(expected);
        expect([...document.querySelectorAll("style")].filter(style => /data-clinic-ui/.test(style.textContent ?? "") && !clinicRoot().contains(style))).toEqual([]);
    });

    test("ours was drawn because the look didn't come: the open screen stays so, the next one has the look, and nothing says that it changed @LOOK-059", async () => {
        const painted = document.createElement("div");
        painted.id = "clinic-first-paint";
        painted.dataset.state = "ours";
        document.body.prepend(painted);
        const {go} = await open({look: {theme: "nabd"}});
        expect(document.getElementById("clinic-first-paint"), "the frame took its place").toBeNull();
        expect(lookOf()).toEqual(NASIM);
        await go("/forms");
        expect(lookOf()).toEqual(NABD);
        expect(sentences()).toEqual([]);
        await go("/printouts");
        expect(sentences()).toEqual([]);
    });

    test.each(["ar", "en"] as const)("it changes while a form is half filled in: nothing moves until the next screen, which says so once (%s) @LOOK-067", async lang => {
        const {user, go, tell} = await open({lang, look: {theme: "nabd"}});
        const heard = listen();
        const field = screen.getByRole("textbox", {name: "Note"});
        await user.type(field, "Half a sen");
        await tell(says({theme: "nasim", color: "#C8102E"}));
        expect(lookOf()).toEqual(NABD);
        expect(sentences()).toEqual([]);
        await user.keyboard("tence");
        expect(screen.getByRole("textbox", {name: "Note"})).toBe(field);
        expect(field).toHaveValue("Half a sentence");

        await go("/forms");
        expect(lookOf()).toEqual(RED);
        expect(sentences()).toEqual([CHANGED[lang](NAME)]);
        expect(heard.filter(text => text === CHANGED[lang](NAME)), "read out politely, once").toHaveLength(1);

        await go("/printouts");
        expect(lookOf()).toEqual(RED);
        expect(sentences()).toEqual([]);
    });

    test("an address that only takes another's place is still the same screen @LOOK-095", async () => {
        const {go, tell} = await open({look: {theme: "nabd"}});
        await tell(says({theme: "nasim", color: "#C8102E"}));
        await go("/forms", {replace: true});
        expect(lookOf()).toEqual(NABD);
        expect(sentences()).toEqual([]);
        await go("/printouts");
        expect(lookOf()).toEqual(RED);
    });

    test("two answers say what the look is: the one that changed last is right @LOOK-096", async () => {
        const [first, second, third] = [{type: "clinic", look: {theme: "nabd"}}, {type: "clinic", look: {theme: "nasim", color: "#C8102E"}}, {type: "clinic"}];
        const {go, tell} = await open({answers: [first, undefined]});
        await tell({answers: [first, second]});
        await go("/forms");
        expect(lookOf(), "the second says something new").toEqual(RED);
        await tell({answers: [third, second]});
        await go("/printouts");
        expect(lookOf(), "then the first does").toEqual(NASIM);
        // The same again is no news
        await tell({answers: [{...third}, {...second}]});
        await go("/services");
        expect(lookOf()).toEqual(NASIM);
    });

    test("name, letter and look of another clinic come in one drawing @LOOK-064", async () => {
        const {tell} = await open({look: {theme: "nabd"}});
        const drawings: string[] = [];
        const observer = new MutationObserver(() => {
            const [root, banner] = [clinicRoot(), screen.getByRole("banner")];
            drawings.push(`${root.dataset.clinicUi} ${/النور/.test(banner.textContent ?? "") ? "النور" : ""}${/الشفاء/.test(banner.textContent ?? "") ? "الشفاء" : ""}`);
        });
        observer.observe(document.body, {subtree: true, childList: true, attributes: true, characterData: true});
        await tell({clinicId: 2, clinicName: "مركز الشفاء", ...says()});
        observer.disconnect();
        expect([...new Set(drawings)]).toEqual(["nasim الشفاء"]);
        expect(bar().getByText("ش", {exact: true})).toBeInTheDocument();
        expect(sentences(), "another clinic's look is no change").toEqual([]);
    });
});

describe("«the look has changed» @area:ux", () => {
    const CHANGE = {theme: "nasim", color: "#C8102E"};
    /** The person saw the look on this device, in an earlier visit. */
    const sawBefore = async (look: ChosenLook | undefined, personId = 1) => {
        const {unmount} = await open({look, personId});
        unmount();
    };

    test("on a clinic's first day with its look there is nothing to say @LOOK-068", async () => {
        const {go} = await open({look: CHANGE});
        expect(sentences()).toEqual([]);
        await go("/forms");
        expect(sentences()).toEqual([]);
    });

    test("a new member never gets it, also where a colleague saw the former look @LOOK-068", async () => {
        await sawBefore({theme: "nabd"}, 1);
        const {go} = await open({look: CHANGE, personId: 2});
        expect(sentences()).toEqual([]);
        await go("/forms");
        expect(sentences()).toEqual([]);
    });

    test("whoever saw the former look gets it once, on each of their devices @LOOK-087", async () => {
        const visit = async () => {
            const {unmount} = await open({look: CHANGE});
            const said = sentences();
            unmount();
            return said;
        };
        await sawBefore({theme: "nabd"});
        const device = {...localStorage} as Record<string, string>;
        expect(await visit()).toEqual([CHANGED.ar(NAME)]);
        expect(await visit()).toEqual([]);

        localStorage.clear();
        for (const [key, value] of Object.entries(device)) localStorage.setItem(key, value);
        expect(await visit(), "the other device").toEqual([CHANGED.ar(NAME)]);
        expect(await visit()).toEqual([]);
    });

    test("what the device keeps for it is the person's id, no name @LOOK-061 @LOOK-087", async () => {
        await sawBefore({theme: "nabd", logoId: null}, 41);
        const kept = Object.entries({...localStorage} as Record<string, string>).filter(([key]) => key.startsWith("clinichub.clinicLook."));
        expect(kept.map(([key]) => key).sort()).toEqual(["clinichub.clinicLook.1", "clinichub.clinicLook.1.seenBy.41"]);
        for (const [, value] of kept) expect(Object.keys(JSON.parse(value) as object).sort()).toEqual(["color", "theme", "v"]);
        for (const word of ["Mona", "Said", NAME, "النور"]) expect(JSON.stringify(kept)).not.toContain(word);
    });

    test("it goes on its own after 10 seconds, is read politely, and takes no focus @LOOK-069", async () => {
        await sawBefore({theme: "nabd"});
        const clock = stopClock();
        // Who it is comes a moment later, while the person already writes
        const {tell} = await open({look: CHANGE, personId: undefined});
        const field = screen.getByRole("textbox", {name: "Note"});
        act(() => field.focus());
        expect(sentences()).toEqual([]);
        await tell({personId: 1});
        const [place] = saysChanged();
        expect(place).toHaveAttribute("role", "status");
        expect(place.querySelector("button, a, input, [tabindex]")).toBeNull();
        expect(field).toHaveFocus();
        await clock.pass(9_900);
        expect(sentences()).toHaveLength(1);
        await clock.pass(100);
        expect(sentences()).toEqual([]);
        expect(field).toHaveFocus();
    });

    test("where the browser keeps nothing it is never shown, and the look applies all the same @LOOK-062", async () => {
        // Broken once the language is set, which another library keeps
        await i18n.changeLanguage("ar");
        vi.spyOn(i18n, "changeLanguage").mockResolvedValue(i18n.t);
        breakStorage();
        const {go, tell} = await open({look: {theme: "nabd"}});
        expect(lookOf()).toEqual(NABD);
        await tell(says(CHANGE));
        await go("/forms");
        expect(lookOf()).toEqual(RED);
        expect(sentences()).toEqual([]);
    });
});

describe("a clinic's logo @area:ux", () => {
    const [FIRST, SECOND] = ["3f0c0000-0000-4000-8000-000000000001", "3f0c0000-0000-4000-8000-000000000002"];
    const letter = () => bar().queryByText("ن", {exact: true});
    const picture = () => screen.getByRole("banner").querySelector("img");
    let come: () => void;
    let asked: string[];

    beforeEach(() => {
        asked = [];
        let made = 0;
        // jsdom has no object URLs
        vi.stubGlobal("URL", class extends URL {
            static override createObjectURL = () => `blob:logo-${++made}`;
            static override revokeObjectURL = () => undefined;
        });
        const answer = new Promise<void>(resolve => {
            come = resolve;
        });
        server.use(http.get(api("/clinic-look/logo/:id"), async ({params}) => {
            asked.push(String(params.id));
            await answer;
            return new HttpResponse(new Uint8Array([137, 80, 78, 71]), {headers: {"Content-Type": "image/png"}});
        }));
    });

    test("on its way: its place is there and empty, without the letter; then it comes @LOOK-074", async () => {
        await open({look: {theme: "nasim", logoId: FIRST}});
        await waitFor(() => expect(asked).toEqual([FIRST]));
        expect(letter()).toBeNull();
        expect(picture()).toBeNull();
        expect(bar().getByText(reads(NAME))).toBeInTheDocument();
        come();
        await waitFor(() => expect(picture()).toHaveAttribute("src", expect.stringMatching(/^blob:/)));
        fireEvent.load(picture()!);
        expect(letter()).toBeNull();
        expect(bar().getByText(reads(NAME))).toBeInTheDocument();
    });

    test("it can't be read: the letter, and no broken picture @LOOK-074", async () => {
        server.use(http.get(api("/clinic-look/logo/:id"), () => problem(404, "notFound")));
        await open({look: {theme: "nasim", logoId: FIRST}});
        await waitFor(() => expect(letter()).toBeInTheDocument());
        expect(picture()).toBeNull();
    });

    test("it is no picture: the letter, and no broken picture @LOOK-074", async () => {
        come();
        await open({look: {theme: "nasim", logoId: FIRST}});
        await waitFor(() => expect(picture()).not.toBeNull());
        fireEvent.error(picture()!);
        expect(letter()).toBeInTheDocument();
        expect(picture()).toBeNull();
    });

    test("a new logo comes with the next screen, and alone says nothing @LOOK-093", async () => {
        come();
        const {go, tell} = await open({look: {theme: "nabd", logoId: FIRST}});
        await waitFor(() => expect(picture()).not.toBeNull());
        const before = picture()!.getAttribute("src");
        await tell(says({theme: "nabd", logoId: SECOND}));
        expect(picture()).toHaveAttribute("src", before);
        expect(asked).toEqual([FIRST]);
        await go("/forms");
        await waitFor(() => expect(asked).toEqual([FIRST, SECOND]));
        await waitFor(() => expect(picture()?.getAttribute("src")).toMatch(/^blob:/));
        expect(picture()).not.toHaveAttribute("src", before);
        expect(sentences()).toEqual([]);
    });
});
