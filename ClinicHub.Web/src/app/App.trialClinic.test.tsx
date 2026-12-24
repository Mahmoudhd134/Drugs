import {afterEach, beforeEach, describe, expect, test, vi} from "vitest";
import {act, screen, waitFor, within} from "@testing-library/react";
import {http, HttpResponse} from "msw";
import {
    aClinicContext,
    aClinicDetails,
    adminClinicsHandlers,
    ALL_PERMISSIONS,
    aMe,
    api,
    clinicPrintTemplateHandler,
    contextsHandler,
    drugCategoriesHandler,
    drugsHandlers,
    drugTreeHandler,
    expectPath,
    installLayout,
    PLATFORM_CONTEXT,
    problem,
    protocolsHandlers,
    recordRequests,
    refreshSequence,
    server,
    sessionIn,
    startApp,
} from "../test";
import {installIntersectionObserver} from "../test/intersection.ts";
import {setupLinesHandler} from "../test/pages/clinicProfile.ts";
import {read, SETUP_TEXTS} from "../test/pages/foundation.tsx";
import type {LanguageCode} from "../i18n/languages.ts";
import type {Context, Me} from "../features/auth/types.ts";
import type {Announced, SetupLineState} from "../features/foundation/contract/places.ts";

// A trial clinic in the running app: docs/features/foundation/tech.md "In the SPA" (the setup page, the first screen, every
// other clinic), business.md «شاشات العيادة التجريبية» and «القواعد التشغيلية». In a browser: e2e/foundation.

const trial = aClinicContext({clinicId: 1, clinicName: "Trial 1", isTrial: true});

/** What the ready roles of a trial clinic hold (tests/fixtures/permissions.json). */
const ROLES = {
    assistant: ["visits.prepare", "files.upload", "prescriptions.reprint", "bookings.dayList", "bookings.queue"],
    secretary: [
        "patients.list", "patients.edit", "patients.consent", "files.upload", "bookings.dayList", "bookings.edit", "bookings.queue",
        "bookings.order", "bookings.doctorDelay", "bookings.enterMissed",
    ],
    drugsOnly: ["drugs.list", "drugs.details"],
    prescriptions: ["drugs.list", "prescriptions.create"],
};

beforeEach(() => {
    installIntersectionObserver();
    installLayout();
    server.use(
        drugTreeHandler([]),
        ...drugsHandlers([]),
        ...protocolsHandlers([]),
        drugCategoriesHandler(),
        clinicPrintTemplateHandler(),
        ...adminClinicsHandlers([]),
        // What the modules say on the setup page's lines: nothing here
        setupLinesHandler([]),
    );
});

// A menu's item leaves its place deaf for a moment, and without a layout every place is the same one: the mouse leaves it
afterEach(() => void window.dispatchEvent(new PointerEvent("pointermove", {pointerType: "mouse", clientX: 5_000, clientY: 5_000})));

/** The app loaded at `route` by someone in `context` with `permissions`. */
const openAs = async ({lang = "en", route = "/", context = trial, contexts = [context], permissions = ALL_PERMISSIONS, me, meFails = false}: {
    lang?: LanguageCode; route?: string; context?: Context; contexts?: Context[]; permissions?: readonly string[]; me?: Partial<Me>; meFails?: boolean;
}) => {
    server.use(
        refreshSequence(sessionIn(context, contexts)).handler,
        http.get(api("/me"), () => meFails ? problem(500, "unexpected") : HttpResponse.json({...aMe({context}), permissions, ...me})),
    );
    return startApp({route, lang});
};

/** How often the server has answered what the modules say on the lines; it tells this person nothing. */
const countLinesAnswers = () => {
    let count = 0;
    server.use(http.get(api("/clinic-setup/lines"), () => {
        count++;
        return HttpResponse.json([]);
    }));
    return () => count;
};
/** Everything the setup page waits for is there: its heading, the person with their permissions, and the answer about the lines. */
const expectWholeSetupPage = async (t: (typeof SETUP_TEXTS)[LanguageCode], linesAnswers: () => number) => {
    expect(await screen.findByRole("heading", {level: 1, name: t.setup})).toBeInTheDocument();
    // Their name comes with the same answer as their permissions
    expect((await screen.findAllByText("Dr. Sara")).length).toBeGreaterThan(0);
    await waitFor(() => expect(linesAnswers()).toBe(1));
    await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 50));
    });
};

const namesOf = (elements: HTMLElement[]) => elements.map(element => read(element.textContent));
const currentPages = (name: string) => screen.queryByRole("region", {name});

describe.each(["ar", "en"] as const)("the setup page of a trial clinic (%s) @area:access", lang => {
    const t = SETUP_TEXTS[lang];

    test.each([["the owner", ALL_PERMISSIONS], ["an assistant", ROLES.assistant]])(
        "%s: seven lines, eight more behind «more options», in their order @PLACE-021", async (_who, permissions) => {
            const {user} = await openAs({lang, route: "/setup", permissions});
            expect(await screen.findByRole("heading", {level: 1, name: t.setup})).toBeInTheDocument();
            const main = screen.getByRole("main");
            const [seven] = within(main).getAllByRole("list");
            expect(namesOf(within(seven).getAllByRole("listitem"))).toEqual(t.lines);
            expect(within(main).queryByText(t.more[0])).not.toBeInTheDocument();

            const more = within(main).getByRole("button", {name: t.moreOptions});
            expect(more).toHaveAttribute("aria-expanded", "false");
            await user.click(more);
            expect(more).toHaveAttribute("aria-expanded", "true");
            expect(namesOf(within(within(main).getByRole("list", {name: t.moreOptions})).getAllByRole("listitem"))).toEqual(t.more);
        });

    test("«current pages» is the last thing on the page @PLACE-021", async () => {
        const {user} = await openAs({lang, route: "/setup"});
        await user.click(await screen.findByRole("button", {name: t.moreOptions}));
        const block = await screen.findByRole("region", {name: t.currentPages});
        const all = within(screen.getByRole("main")).getAllByRole("listitem");
        expect(namesOf(all)).toEqual([...t.lines, ...t.more, t.prescription, t.protocols, t.drugs]);
        expect(all.slice(-3).every(item => block.contains(item))).toBe(true);
    });

    test.each([
        ["all of them", ALL_PERMISSIONS, [["/", t.prescription], ["/protocols", t.protocols], ["/drugs", t.drugs]]],
        ["prescriptions", ROLES.prescriptions, [["/", t.prescription], ["/drugs", t.drugs]]],
        ["drugs only", ROLES.drugsOnly, [["/drugs", t.drugs]]],
    ])("someone who may open %s finds those links in «current pages» and no other @PLACE-030", async (_what, permissions, links) => {
        await openAs({lang, route: "/setup", permissions});
        const block = await screen.findByRole("region", {name: t.currentPages});
        expect(within(block).getByRole("heading", {name: t.currentPages})).toBeInTheDocument();
        expect(within(block).getAllByRole("link").map(link => [link.getAttribute("href"), read(link.textContent)])).toEqual(links);
    });

    test.each([["assistant", ROLES.assistant], ["secretary", ROLES.secretary]])(
        "an %s, who may open none of them, has no such block, its heading included @PLACE-030", async (_role, permissions) => {
            const lines = countLinesAnswers();
            await openAs({lang, route: "/setup", permissions});
            await expectWholeSetupPage(t, lines);
            expect(currentPages(t.currentPages)).not.toBeInTheDocument();
            expect(screen.queryByText(t.currentPages)).not.toBeInTheDocument();
            expect(within(screen.getByRole("main")).queryAllByRole("link")).toEqual([]);
        });

    test("the line of the clinic's details is a link to their page for who may edit them @PLACE-076", async () => {
        const details = t.lines[4];
        await openAs({lang, route: "/setup", permissions: ["clinic.details"]});
        const links = await within(await screen.findByRole("main")).findAllByRole("link");
        expect(links.map(link => [link.getAttribute("href"), read(link.textContent)])).toEqual([["/clinic-profile", details]]);
    });

    test("for who holds everything of before but not that, the line is its name, and nothing to press @PLACE-076", async () => {
        const lines = countLinesAnswers();
        await openAs({lang, route: "/setup", permissions: ALL_PERMISSIONS});
        await expectWholeSetupPage(t, lines);
        const line = within(screen.getByRole("main")).getAllByRole("listitem")[4];
        expect(read(line.textContent)).toBe(t.lines[4]);
        expect(line.querySelector("a, button")).toBeNull();
    });

    test("the permissions couldn't be read: the block says so, and «try again» brings the links @PLACE-030", async () => {
        const {user} = await openAs({lang, route: "/setup", meFails: true});
        const block = await screen.findByRole("region", {name: t.currentPages});
        expect(await within(block).findByText(t.failed)).toBeInTheDocument();
        expect(within(block).queryByRole("link")).not.toBeInTheDocument();

        server.use(http.get(api("/me"), () => HttpResponse.json(aMe({context: trial}))));
        await user.click(within(block).getByRole("button", {name: t.tryAgain}));
        expect(await screen.findByRole("link", {name: t.protocols})).toBeInTheDocument();
        expect(screen.queryByText(t.failed)).not.toBeInTheDocument();
    });

    test.each([
        ["prescriptions", ROLES.prescriptions, "/"],
        ["all of today's pages", ALL_PERMISSIONS, "/"],
        ["drugs only", ROLES.drugsOnly, "/setup"],
        ["none of them", ROLES.secretary, "/setup"],
        ["nothing at all", [], "/setup"],
    ])("someone who may open %s starts at the right screen @PLACE-031", async (_what, permissions, path) => {
        await openAs({lang, permissions});
        if (path === "/") expect(await screen.findByRole("heading", {level: 1, name: t.prescription})).toBeInTheDocument();
        else expect(await screen.findByRole("heading", {level: 1, name: t.setup})).toBeInTheDocument();
        await expectPath(path);
        expect(screen.queryByText(t.noPermission)).not.toBeInTheDocument();
    });
});

/** What the module says of the clinic's details, written out: docs/features/foundation/business.md. */
const DETAILS_LINE = {
    ar: {holds: "الاسم المختصر والهاتف والعنوان", noShortName: "الاسم المختصر ناقص. بدونه لا تُرسل رسائل للمرضى.", noPhone: "رقم العيادة ناقص"},
    en: {
        holds: "Short name, phone and address", noShortName: "The short name is missing. Without it, no messages go to patients.",
        noPhone: "The clinic's phone number is missing",
    },
};

describe.each(["ar", "en"] as const)("what stands beside the names on the setup page (%s) @area:access", lang => {
    const t = SETUP_TEXTS[lang];
    const said = DETAILS_LINE[lang];
    const details = t.lines[4];
    const MAY_EDIT = [...ALL_PERMISSIONS, "clinic.details"];
    const lines = () => namesOf(within(screen.getByRole("main")).getAllByRole("listitem"));
    /** The clinic's details with this missing, by the key the server sends. */
    const lacks = (missing?: string): Announced<SetupLineState> => ({
        line: "clinicProfile", failed: false,
        answers: [{state: {key: "clinicProfile.line.state"}, missing: missing ? {key: `clinicProfile.line.${missing}`} : null}],
    });

    test.each([
        ["with nothing written", "bothMissing", ` · ${said.noShortName} ${said.noPhone}`],
        ["without a short name", "shortNameMissing", ` · ${said.noShortName}`],
        ["without a phone", "phoneMissing", ` · ${said.noPhone}`],
        ["whole", undefined, ""],
    ])("the clinic's details %s: the sentence on their line @CLIN-030", async (_what, missing, sentence) => {
        server.use(setupLinesHandler([lacks(missing)]));
        await openAs({lang, route: "/setup", permissions: MAY_EDIT});
        await waitFor(() => expect(lines()[4]).toBe(`${details}${said.holds}${sentence}`));
    });

    test("a line without a page says nothing beside its name, whatever its module says, or when it failed @PLACE-077", async () => {
        server.use(setupLinesHandler([
            {line: "staff", failed: false, answers: [{state: {key: "staffing.line.staff", values: {count: 5}}, missing: {key: "staffing.line.nobodySeesPatients"}}]},
            {line: "services", failed: true, answers: []},
            lacks(),
            {line: "dataDownload", failed: true, answers: []},
        ]));
        const {user} = await openAs({lang, route: "/setup", permissions: MAY_EDIT});
        // They come with one answer: this one is there, so the others would be too
        await waitFor(() => expect(lines()[4]).toBe(details + said.holds));
        await user.click(screen.getByRole("button", {name: t.moreOptions}));
        expect(lines()).toEqual([
            ...t.lines.map(name => name === details ? details + said.holds : name), ...t.more, t.prescription, t.protocols, t.drugs,
        ]);
    });
});

describe.each([
    ["ar", "English", "en"],
    ["en", "العربية", "ar"],
] as const)("the other language in a trial clinic's menus (%s) @area:i18n", (lang, name, code) => {
    test.each([["the person's name", "Dr. Sara"], ["the bottom bar's last button", SETUP_TEXTS[lang].moreOfMenu]])(
        `under %s «${name}» is marked as its own language, and it alone @PLACE-041`, async (_where, opener) => {
            const {user} = await openAs({lang, route: "/setup"});
            await user.click(await screen.findByRole("button", {name: opener}));
            const item = await screen.findByRole("menuitem", {name});
            const marked = [...screen.getByRole("menu").querySelectorAll("[lang]")];
            expect(marked.map(element => [element.getAttribute("lang"), read(element.textContent)])).toEqual([[code, name]]);
            expect(item.contains(marked[0]) || item === marked[0]).toBe(true);
            expect(document.documentElement).toHaveAttribute("lang", lang);
        });
});

test.each([
    ["ar", "تبديل العيادة", "اختر العيادة"],
    ["en", "Switch clinic", "Choose a clinic"],
] as const)("a clinic chosen soon after the menu brought the choice, where the menu stood, opens (%s) @area:access @PLACE-047", async (lang, switchClinic, choose) => {
    const other = aClinicContext({clinicId: 2, clinicName: "Clinic 2"});
    const asked: unknown[] = [];
    const {user} = await openAs({lang, route: "/setup", contexts: [trial, other]});
    server.use(contextsHandler([trial, other]), http.post(api("/auth/context"), async ({request}) => {
        asked.push(await request.json());
        return HttpResponse.json(sessionIn(other, [trial, other]));
    }));
    await user.click(await screen.findByRole("button", {name: "Dr. Sara"}));
    await user.click(await screen.findByRole("menuitem", {name: switchClinic}));
    expect(await screen.findByRole("heading", {level: 1, name: choose})).toBeInTheDocument();
    // Longer than a double press. Without a layout the clinic lies where the item was
    await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 700));
    });
    await user.click(screen.getByRole("button", {name: /Clinic 2/}));
    await waitFor(() => expect(asked).toHaveLength(1));
});

test.each([
    ["ar", "a destination", "/", SETUP_TEXTS.ar.setup, "ar"],
    ["en", "a destination", "/", SETUP_TEXTS.en.setup, "en"],
    ["ar", "the other language", "/setup", "English", "en"],
    ["en", "the other language", "/setup", "العربية", "ar"],
] as const)("%s: after %s behind «المزيد» what lies where the menu stood can be pressed, later than a double press @area:access @PLACE-048", async (lang, _what, route, item, then) => {
    const {user} = await openAs({lang, route});
    await user.click(await screen.findByRole("button", {name: SETUP_TEXTS[lang].moreOfMenu}));
    await user.click(await screen.findByRole("menuitem", {name: item}));
    expect(await screen.findByRole("heading", {level: 1, name: SETUP_TEXTS[then].setup})).toBeInTheDocument();
    await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 700));
    });
    const more = within(screen.getByRole("main")).getByRole("button", {name: SETUP_TEXTS[then].moreOptions});
    await user.click(more);
    expect(more).toHaveAttribute("aria-expanded", "true");
});

describe.each([["ar", "تسجيل الخروج"], ["en", "Log out"]] as const)("logging out of a trial clinic with unsaved changes (%s) @area:auth", (lang, logOut) => {
    test.each([["staying", false], ["leaving", true]])("the question comes before the logout; %s @TPL-248", async (_answer, leaves) => {
        const app = await openAs({lang, route: "/setup"});
        // Of this load of the app: what a screen with unsaved changes registers
        const {registerLeaveCheck} = await import("../features/printTemplates/unsavedGuard.ts");
        let answer: (leave: boolean) => void = () => undefined;
        const question = vi.fn(() => new Promise<boolean>(resolve => {
            answer = resolve;
        }));
        registerLeaveCheck(question);
        server.use(
            http.post(api("/auth/logout"), () => new HttpResponse(null, {status: 204})),
            http.get(api("/auth/otp/mode"), () => HttpResponse.json({mode: "Sms"})),
        );
        const recorded = recordRequests();
        const logouts = () => recorded.requests.filter(({path}) => path === "/auth/logout").length;

        await app.user.click(await screen.findByRole("button", {name: "Dr. Sara"}));
        await app.user.click(await screen.findByRole("menuitem", {name: logOut}));
        await waitFor(() => expect(question.mock.calls.length + logouts()).toBeGreaterThan(0));
        expect({asked: question.mock.calls.length, loggedOut: logouts()}).toEqual({asked: 1, loggedOut: 0});

        await act(async () => answer(leaves));
        if (leaves) {
            await expectPath("/login");
            expect(logouts()).toBe(1);
        } else {
            await act(async () => {
                await new Promise(resolve => setTimeout(resolve, 50));
            });
            expect(logouts()).toBe(0);
            expect(app.session.getSession().status).toBe("authenticated");
            expect(screen.getByRole("heading", {level: 1, name: SETUP_TEXTS[lang].setup})).toBeInTheDocument();
        }
    });
});

describe.each(["ar", "en"] as const)("the template clinic and the platform (%s) @area:access", lang => {
    const t = SETUP_TEXTS[lang];
    const template = aClinicContext({clinicId: 9, clinicName: "Template", isTemplate: true, roles: []});
    const superAdmin = {user: {id: 1, phone: "+201001234567", isSuperAdmin: true}, staff: null};
    /** Links of the menu; the phone's drawer is a copy of it. */
    const menuLinks = async () => {
        const [menu] = await screen.findAllByRole("navigation");
        return within(menu).getAllByRole("link").map(link => [link.getAttribute("href"), read(link.textContent)]);
    };
    const expectNothingNew = () => {
        for (const name of [...t.menu, ...t.lines]) expect(screen.queryByText(name), name).not.toBeInTheDocument();
        expect(document.querySelector("[data-clinic-ui]")).toBeNull();
    };

    test("the template has the menu of before, and no setup page @PLACE-027", async () => {
        await openAs({lang, route: "/setup", context: template, contexts: [PLATFORM_CONTEXT, template], me: superAdmin});
        await expectPath("/");
        await waitFor(async () => expect(await menuLinks()).toEqual([["/", t.prescription], ["/protocols", t.protocols], ["/drugs", t.drugs]]));
        expectNothingNew();
    });

    test("the platform has its own menu, and no setup page @PLACE-027", async () => {
        await openAs({lang, route: "/setup", context: PLATFORM_CONTEXT, contexts: [PLATFORM_CONTEXT, template], permissions: [], me: superAdmin});
        await expectPath("/admin");
        const [clinics, categories] = lang === "ar" ? ["العيادات", "التصنيفات"] : ["Clinics", "Categories"];
        expect(await menuLinks()).toEqual([["/admin", clinics], ["/admin/drugs", t.drugs], ["/admin/categories", categories]]);
        expectNothingNew();
    });

    test("the platform opens a trial clinic's page: our look, and the clinic's name in the title @LOOK-071", async () => {
        localStorage.setItem("clinichub.clinicLook.last", "1");
        server.use(...adminClinicsHandlers([aClinicDetails({id: 1, name: "Trial 1"})]));
        await openAs({lang, route: "/admin/clinics/1", context: PLATFORM_CONTEXT, permissions: [], me: superAdmin});
        expect(await screen.findByRole("heading", {level: 1, name: "Trial 1"})).toBeInTheDocument();
        expectNothingNew();
        expect(document.querySelector("#clinic-first-paint")).toBeNull();
    });

    test("from a trial clinic to the platform: nothing of its look is left on the page @LOOK-065", async () => {
        const inTrial = {...trial, look: {theme: "nabd", color: "#C8102E"}};
        const app = await openAs({lang, route: "/setup", context: inTrial, contexts: [PLATFORM_CONTEXT, trial], me: superAdmin});
        await screen.findByRole("heading", {level: 1, name: t.setup});
        expect(document.querySelector("[data-clinic-ui^=nabd]")).not.toBeNull();
        server.use(http.get(api("/me"), () => HttpResponse.json({...aMe({context: PLATFORM_CONTEXT}), permissions: [], ...superAdmin})));
        act(() => app.session.setSession(sessionIn(PLATFORM_CONTEXT, [PLATFORM_CONTEXT, trial])));
        await expectPath("/admin");
        await screen.findAllByRole("navigation");
        expectNothingNew();
        const outside = [document.documentElement, document.body].flatMap(element => [...element.attributes].map(({value}) => value));
        expect(outside.filter(value => /clinic-ui|--/.test(value))).toEqual([]);
        expect([...document.querySelectorAll("style")].filter(style => /data-clinic-ui/.test(style.textContent ?? ""))).toEqual([]);
    });
});
