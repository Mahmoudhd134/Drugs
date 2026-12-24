import {beforeEach, describe, expect, test} from "vitest";
import {fireEvent, screen, waitFor, within} from "@testing-library/react";
import {http, HttpResponse} from "msw";
import {
    aClinicContext,
    api,
    clinicPrintTemplateHandler,
    contextsHandler,
    drugCategoriesHandler,
    drugsHandlers,
    drugTreeHandler,
    expectPath,
    meByContext,
    networkError,
    problem,
    protocolsHandlers,
    recordRequests,
    refreshSequence,
    server,
    sessionIn,
    startApp,
} from "../test";
import {installIntersectionObserver} from "../test/intersection.ts";
import type {LanguageCode} from "../i18n/languages.ts";

// The strip of a trial copy in the running app: docs/features/operations/tech.md "The strip" and "API", business.md
// «القواعد التشغيلية» and «الرسائل التي تظهر للمستخدم». Where it lies on the screen is e2e/operations/trial-strip.spec.ts.

const clinicA = aClinicContext({clinicId: 1, clinicName: "Clinic A"});
const clinicB = aClinicContext({clinicId: 2, clinicName: "Clinic B"});

const TEXTS = {
    ar: {
        strip: "نسخة تجربة. لا تكتب فيها بيانات مريض حقيقي.",
        account: "الحساب", switchClinic: "تبديل العيادة", drugs: "الأدوية", phone: /رقم الموبايل/, sendCode: "إرسال الكود", language: "اللغة",
    },
    en: {
        strip: "Trial copy. Don't enter real patient data.",
        account: "Account", switchClinic: "Switch clinic", drugs: "Drugs", phone: /Mobile number/, sendCode: "Send code", language: "Language",
    },
} satisfies Record<LanguageCode, unknown>;
const ANY_STRIP = /نسخة تجربة|Trial copy/;

const deployment = (answer: () => Response | Promise<Response>) => http.get(api("/deployment"), answer);
const trialCopy = () => deployment(() => HttpResponse.json({isTrialCopy: true}));

beforeEach(() => {
    installIntersectionObserver();
    server.use(
        meByContext(),
        contextsHandler([clinicA, clinicB]),
        drugTreeHandler([]),
        ...drugsHandlers([]),
        ...protocolsHandlers([]),
        drugCategoriesHandler(),
        clinicPrintTemplateHandler(),
        http.post(api("/auth/context"), () => HttpResponse.json(sessionIn(clinicB, [clinicA, clinicB]))),
    );
});

/** The app on the prescription page of clinic A, of a user with two clinics. */
const inClinicA = async (lang: LanguageCode) => {
    server.use(refreshSequence(sessionIn(clinicA, [clinicA, clinicB])).handler);
    const app = await startApp({route: "/", lang});
    await screen.findByTitle("Clinic A");
    return app;
};

const switchToB = async (app: Awaited<ReturnType<typeof startApp>>, lang: LanguageCode) => {
    const t = TEXTS[lang];
    await app.user.click(screen.getByRole("button", {name: t.account}));
    await app.user.click(await screen.findByRole("menuitem", {name: t.switchClinic}));
    await expectPath("/select-clinic");
    await app.user.click(await screen.findByRole("button", {name: /Clinic B/}));
    await screen.findByTitle("Clinic B");
};

/** The app on the login page of a visitor whose login (the shown code is sent by itself) lands in clinic A. */
const visitor = async (lang: LanguageCode) => {
    server.use(
        refreshSequence(problem(401, "unauthorized")).handler,
        http.get(api("/auth/otp/mode"), () => HttpResponse.json({mode: "Display"})),
        http.post(api("/auth/otp/request"), () => HttpResponse.json({expiresInSeconds: 300, resendAfterSeconds: 60, devCode: "123456"})),
        http.post(api("/auth/otp/verify"), () => HttpResponse.json(sessionIn(clinicA))),
    );
    const app = await startApp({route: "/login", lang});
    const phone = await screen.findByRole("textbox", {name: TEXTS[lang].phone});
    const signIn = async () => {
        await app.user.type(phone, "01001234567");
        await app.user.click(screen.getByRole("button", {name: TEXTS[lang].sendCode}));
        await screen.findByTitle("Clinic A");
    };
    return {...app, phone, signIn};
};

describe.each(["ar", "en"] as const)("the strip of a trial copy (%s) @area:ux", lang => {
    const t = TEXTS[lang];

    test("nothing closes it: no button in it, no click, no key, not a change of clinic, not a reload @RUN-021", async () => {
        server.use(trialCopy());
        const app = await inClinicA(lang);
        const strip = await screen.findByText(t.strip);
        expect(strip.querySelectorAll("*"), "the sentence and nothing else").toHaveLength(0);
        expect(strip).not.toHaveAttribute("tabindex");

        await app.user.click(strip);
        await app.user.dblClick(strip);
        for (const key of ["{Escape}", "{Delete}", "{Enter}", " "]) await app.user.keyboard(key);
        fireEvent.keyDown(strip, {key: "Escape"});
        expect(screen.getByText(t.strip)).toBeVisible();

        await switchToB(app, lang);
        expect(screen.getByText(t.strip)).toBeVisible();

        app.unmount();
        server.use(refreshSequence(sessionIn(clinicB, [clinicA, clinicB])).handler);
        await startApp({route: "/", lang});
        expect(await screen.findByText(t.strip)).toBeVisible();
    });

    test("the answer is late: no strip, sign-in works, and the strip comes with the answer @RUN-026", async () => {
        let answer = () => { /* set below */ };
        const late = new Promise<void>(resolve => { answer = resolve; });
        server.use(deployment(async () => {
            await late;
            return HttpResponse.json({isTrialCopy: true});
        }));
        const app = await visitor(lang);
        expect(screen.queryByText(ANY_STRIP)).not.toBeInTheDocument();
        await app.signIn();
        expect(screen.queryByText(ANY_STRIP)).not.toBeInTheDocument();
        answer();
        expect(await screen.findByText(t.strip)).toBeVisible();
    });
});

describe("what the browser is told of the copy @area:ux", () => {
    test("the answer comes while the phone is typed: the strip shows, the number and the cursor stay @RUN-026", async () => {
        let answer = () => { /* set below */ };
        const late = new Promise<void>(resolve => { answer = resolve; });
        server.use(deployment(async () => {
            await late;
            return HttpResponse.json({isTrialCopy: true});
        }));
        const {user, phone} = await visitor("ar");
        await user.type(phone, "010012");
        const typed = (phone as HTMLInputElement).value;
        answer();
        await screen.findByText(TEXTS.ar.strip);
        expect(phone).toHaveValue(typed);
        expect(phone).toHaveFocus();
    });

    test.each([
        ["500", () => problem(500, "unexpected")],
        ["404", () => problem(404, "notFound")],
        ["no connection", networkError],
        ["an answer without the word", () => HttpResponse.json({})],
        ["a page instead of an answer", () => HttpResponse.html("<!doctype html><title>Proxy</title>")],
    ])("the answer fails (%s): no strip, no message, and sign-in works @RUN-026", async (_, answer) => {
        const {requests} = recordRequests();
        server.use(deployment(answer));
        const app = await visitor("ar");
        await waitFor(() => expect(requests.some(r => r.path === "/deployment")).toBe(true));
        await app.signIn();
        expect(screen.queryByText(ANY_STRIP)).not.toBeInTheDocument();
        expect(screen.queryByRole("alert")).not.toBeInTheDocument();
        expect(screen.queryByRole("status")).not.toBeInTheDocument();
    });

    test("asked once in a visit: not again at sign-in, on another page, after a change of clinic or of language @RUN-029", async () => {
        const {requests} = recordRequests();
        const asked = () => requests.filter(r => r.path === "/deployment").length;
        server.use(trialCopy());
        const app = await inClinicA("en");
        await screen.findByText(TEXTS.en.strip);
        await app.user.click(within(screen.getAllByRole("navigation")[0]).getByRole("link", {name: TEXTS.en.drugs}));
        await expectPath("/drugs");
        await switchToB(app, "en");
        await app.user.click(screen.getByRole("button", {name: TEXTS.en.language}));
        await app.user.click(await screen.findByRole("menuitem", {name: "العربية"}));
        expect(await screen.findByText(TEXTS.ar.strip), "its sentence follows the language").toBeVisible();
        expect(asked()).toBe(1);
    });

    test("a part of the page of its own, before the app bar, in nothing read out by itself, and the same one after a change of page or clinic @RUN-027", async () => {
        server.use(trialCopy());
        const app = await inClinicA("ar");
        await screen.findByText(TEXTS.ar.strip);
        const part = screen.getByRole("complementary");
        expect(part).toHaveTextContent(TEXTS.ar.strip);
        expect(part.closest("header, main, nav, [aria-live], [role=status], [role=alert], [role=log]")).toBeNull();
        expect(part.compareDocumentPosition(screen.getByRole("banner")) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

        await app.user.click(within(screen.getAllByRole("navigation")[0]).getByRole("link", {name: TEXTS.ar.drugs}));
        await expectPath("/drugs");
        await switchToB(app, "ar");
        expect(screen.getByRole("complementary"), "not a new one to read").toBe(part);
    });
});
