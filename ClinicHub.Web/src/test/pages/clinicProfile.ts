import {act, screen} from "@testing-library/react";
import type {UserEvent} from "@testing-library/user-event";
import {createElement} from "react";
import {http, HttpResponse} from "msw";
import {vi} from "vitest";
import type {Permission} from "../../features/access/permissions.ts";
import type {SetupLine} from "../../features/foundation/contract/parts.ts";
import type {Announced, SetupLineState} from "../../features/foundation/contract/places.ts";
import type {ClinicProfile, ProfileChanges, ProfileField} from "../../features/foundation/profile/api.ts";
import {ClinicProfilePage} from "../../features/foundation/profile/ClinicProfilePage.tsx";
import type {LanguageCode} from "../../i18n/languages.ts";
import {ALL_PERMISSIONS} from "../data.ts";
import {api, networkError, problem} from "../msw.ts";
import {server} from "../server.ts";
import {leaveWithMouse, nextPress} from "../testUi.tsx";
import {read, renderFoundation} from "./foundation.tsx";

/** The page of the clinic's details and a server of its own (docs/features/foundation/tech.md). */

export const FULL_NAME = "عيادة النور للأمراض الجلدية";

/** Written out from the agreed texts, never imported from `locales`. */
export const PROFILE_TEXTS = {
    ar: {
        page: "طرق العمل وعنوان العيادة", fullName: "اسم العيادة", setup: "إعداد العيادة",
        shortName: "الاسم المختصر", phone: "هاتف العيادة", address: "العنوان", save: "احفظ",
        shortNameHelp: "يظهر على موبايل المريض. لا تكتب التخصص.",
        whereShown: "تظهر في الرسائل. الورق المطبوع يعدّله فريق المنصة.",
        confirm: "تغيير بيانات العيادة؟", effect: "تظهر في كل رسالة تُفتح بعد الآن. ما أُرسل لا يتغير.", change: "غيّر بيانات العيادة",
        now: "الآن", after: "بعد التغيير", startsNow: "يبدأ الآن.", nothing: "لا شيء", notNow: "ليس الآن",
        saved: "حُفظت بيانات العيادة.", notSaved: /^لم يُحفظ/, unknown: /^لا نعرف هل حُفظ/, check: "تأكد الآن",
        notRecorded: "لم يُسجَّل: لا يوجد إنترنت، ولن يُرسل وحده. اضغط مرة أخرى عندما يعود.",
        notAllowed: "لم يُحفظ شيء: لم تعد لديك صلاحية تعديل بيانات العيادة. ما كتبته ما زال هنا.",
        changedByOther: "شخص آخر غيّر هذا وهو مفتوح عندك. افتحه من جديد لترى التغيير، ثم أضف تغييرك.",
        invalidText: "النص يحتوي على رموز غير مسموح بها.", shortNameTooLong: "اختصره إلى 30 حرفًا", phoneInvalid: "اكتب رقم الهاتف بالأرقام، من 5 إلى 15 رقمًا", addressTooLong: "اختصره إلى 120 حرفًا",
        leave: "تخرج بلا حفظ؟", leaveText: "ما كتبته لم يُحفظ.", leaveAct: "اخرج بلا حفظ",
        notShown: /^لم نستطع عرض هذ/, tryAgain: "حاول مرة أخرى", loading: "جارٍ التحميل", logout: "تسجيل الخروج", noServer: "تعذّر الاتصال بالخادم. تحقّق من الاتصال.", switchClinic: "تبديل العيادة",
    },
    en: {
        page: "How we work and clinic address", fullName: "Clinic name", setup: "Clinic setup",
        shortName: "Short name", phone: "Clinic phone", address: "Address", save: "Save",
        shortNameHelp: "Shown on the patient's phone. Don't include the specialty.",
        whereShown: "Shown in messages. The platform team changes printed paper.",
        confirm: "Change the clinic's details?", effect: "Appears in every message opened from now on. Sent messages don't change.", change: "Change the clinic's details",
        now: "Now", after: "After the change", startsNow: "It starts now.", nothing: "Nothing", notNow: "Not now",
        saved: "The clinic's details are saved.", notSaved: /^Not saved/, unknown: /^We don't know if it was saved/, check: "Check now",
        notRecorded: "Not recorded: there is no internet, and it won't be sent by itself. Press again when it is back.",
        notAllowed: "Nothing was saved: you no longer have permission to change the clinic's details. What you wrote is still here.",
        changedByOther: "Someone else changed this while you had it open. Open it again to see their change, then add yours.",
        invalidText: "The text contains characters that aren't allowed.", shortNameTooLong: "Shorten it to 30 characters", phoneInvalid: "Write the phone number in digits, 5 to 15 of them", addressTooLong: "Shorten it to 120 characters",
        leave: "Leave without saving?", leaveText: "What you wrote isn't saved.", leaveAct: "Leave without saving",
        notShown: /^We couldn't show this/, tryAgain: "Try again", loading: "Loading", logout: "Log out", noServer: "Can't reach the server. Check your connection.", switchClinic: "Switch clinic",
    },
} as const satisfies Record<LanguageCode, unknown>;
export type ProfileTexts = (typeof PROFILE_TEXTS)[LanguageCode];

/** A clinic's details as the server gives them; nothing written yet unless said. */
export const aClinicProfile = (fields: Partial<ClinicProfile> = {}): ClinicProfile =>
    ({name: FULL_NAME, shortName: null, phone: null, address: null, numbers: {shortName: 0, phone: 0, address: 0}, ...fields});
/** All three written, each once. */
export const WRITTEN = {
    shortName: "عيادة النور", phone: "0223456789", address: "12 شارع النيل", numbers: {shortName: 1, phone: 1, address: 1},
} satisfies Partial<ClinicProfile>;

const FIELDS = ["shortName", "phone", "address"] as const satisfies readonly ProfileField[];
/** What the server refuses, whatever the page let through. */
const FAULTS: Record<ProfileField, { code: string; isWrong: (value: string) => boolean }> = {
    shortName: {code: "shortNameTooLong", isWrong: value => value.length > 30},
    phone: {code: "clinicPhoneInvalid", isWrong: value => value !== "" && !/^\+?\d{5,15}$/.test(value.replace(/[\s-]/g, ""))},
    address: {code: "addressTooLong", isWrong: value => value.length > 120},
};

type Put = ProfileChanges & { operation: string };
/** How a save ends: `lost…`: the connection breaks before or after the server saved. */
type SaveEnd = "saves" | "fails" | "lostUnsaved" | "lostSaved" | "notAllowed" | { refuses: { code: string; field: ProfileField }[] };

/**
 * A server that keeps the details and the number of each, and every save it was sent. `read` and `save` say how the next answers end,
 * until they are set again, `check` those to "was it saved?"; `hold`, `holdSaves` and `holdChecks` keep every answer to a read, a save or that question
 * until their function is called.
 */
export const clinicProfileServer = (start: Partial<ClinicProfile> = {}) => {
    let profile = aClinicProfile(start);
    const held: { read?: Promise<void>; save?: Promise<void>; check?: Promise<void> } = {};
    const puts: Put[] = [];
    const checks: string[] = [];
    let reads = 0;
    const done = new Set<string>();
    const how: { read: "gives" | "fails"; save: SaveEnd; check: "gives" | "fails" } = {read: "gives", save: "saves", check: "gives"};

    const hold = (what: keyof typeof held) => {
        let release!: () => void;
        held[what] = new Promise(resolve => {
            release = () => {
                held[what] = undefined;
                resolve();
            };
        });
        return release;
    };
    const write = (changes: ProfileChanges) => {
        for (const field of FIELDS) {
            const change = changes[field];
            if (!change) continue;
            profile = {...profile, [field]: change.value.trim() || null, numbers: {...profile.numbers, [field]: profile.numbers[field] + 1}};
        }
    };
    const save = ({operation, ...changes}: Put) => {
        if (done.has(operation)) return HttpResponse.json(profile);
        const faults = FIELDS.filter(field => FAULTS[field].isWrong(changes[field]?.value.trim() ?? "")).map(field => ({code: FAULTS[field].code, field}));
        if (faults.length) return problem(400, faults[0].code, {errors: faults});
        if (FIELDS.some(field => changes[field] && changes[field].seen !== profile.numbers[field])) return problem(409, "changedByOther");
        write(changes);
        done.add(operation);
        return HttpResponse.json(profile);
    };

    const handlers = [
        http.get(api("/clinic-profile"), async () => {
            reads++;
            await held.read;
            return how.read === "fails" ? problem(500, "unexpected") : HttpResponse.json(profile);
        }),
        http.put(api("/clinic-profile"), async ({request}) => {
            const put = await request.json() as Put;
            puts.push(put);
            await held.save;
            if (typeof how.save === "object") return problem(400, how.save.refuses[0].code, {errors: how.save.refuses});
            switch (how.save) {
                case "fails": return problem(500, "unexpected");
                case "notAllowed": return problem(403, "forbidden");
                case "lostUnsaved": return networkError();
                case "lostSaved":
                    save(put);
                    return networkError();
                case "saves": return save(put);
            }
        }),
        http.get(api("/saved-changes/:operation"), async ({params}) => {
            const operation = String(params.operation);
            checks.push(operation);
            await held.check;
            if (how.check === "fails") return networkError();
            return HttpResponse.json({saved: done.has(operation)});
        }),
        setupLinesHandler([{line: "clinicProfile", failed: false, answers: [{state: {key: "clinicProfile.line.state"}}]}]),
        clinicDayHandler({today: "2027-01-02", now: "2027-01-02T16:00:00Z"}),
    ];
    return {
        handlers, puts, checks, how,
        profile: () => profile,
        /** How often the details were asked for. */
        reads: () => reads,
        /** Someone else saves these meanwhile. */
        otherSaves: (values: Partial<Record<ProfileField, string>>) =>
            write(Object.fromEntries(Object.entries(values).map(([field, value]) => [field, {value, seen: 0}]))),
        /** The save that was lost on its way reaches the server after all. */
        arrivesLate: () => {
            save(puts[puts.length - 1]);
        },
        /** The platform gives the clinic another full name. */
        rename: (name: string) => {
            profile = {...profile, name};
        },
        hold: () => hold("read"),
        holdSaves: () => hold("save"),
        holdChecks: () => hold("check"),
    };
};

export const clinicDayHandler = (answer: { today: string; now: string }) => http.get(api("/clinic-day"), () => HttpResponse.json(answer));
/** What the modules say on the setup page's lines; asked for one line, that one. */
export const setupLinesHandler = (lines: readonly Announced<SetupLineState>[]) => http.get(api("/clinic-setup/lines"), ({request}) => {
    const only = new URL(request.url).searchParams.get("only") as SetupLine | null;
    return HttpResponse.json(lines.filter(({line}) => !only || line === only));
});

/** A field of the page, also while a window over it hides it from a reader. */
const named = (label: string) => ({name: (name: string) => read(name) === label || read(name).startsWith(`${label} (`), hidden: true});
export const fieldOf = (label: string) => screen.getByRole<HTMLInputElement>("textbox", named(label));

/** The person's next press, not the second of a double one, wherever a press before it was: without a layout every place is the same. */
export const press = async (user: UserEvent, element: HTMLElement) => {
    leaveWithMouse();
    nextPress();
    await user.click(element);
};
/** Puts this into the field in place of what stands there. */
export const write = async (user: UserEvent, label: string, text: string) => {
    const field = fieldOf(label);
    await user.clear(field);
    if (!text) return;
    await user.click(field);
    await user.paste(text);
};

/**
 * The page in a trial clinic's frame, with its server: one that holds `profile`, or `answers`, which the test told something before.
 * `permissions`: the person's; unless said they may edit the details.
 */
export const renderProfile = async ({lang = "ar", route = "/clinic-profile", profile, answers = clinicProfileServer(profile), permissions = MAY_EDIT}: {
    lang?: LanguageCode; route?: string; profile?: Partial<ClinicProfile>; answers?: ReturnType<typeof clinicProfileServer>; permissions?: readonly Permission[];
} = {}) => {
    server.use(...answers.handlers);
    const rendered = await renderFoundation({lang, route, permissions, pages: [{part: "clinicProfile", path: "/clinic-profile", element: createElement(ClinicProfilePage)}]});
    const t = PROFILE_TEXTS[lang];
    return {
        ...rendered, answers, t,
        /** Presses «احفظ» and gives the window that asks. */
        askToSave: async () => {
            await press(rendered.user, screen.getByRole("button", {name: t.save}));
            return screen.findByRole("dialog", {name: t.confirm});
        },
    };
};

/** What a person holds who may open everything, the details' editing among it. */
export const MAY_EDIT: readonly Permission[] = [...new Set<Permission>([...ALL_PERMISSIONS, "clinic.details"])];

/** The device loses its internet, or has it back. */
export const connect = (isOnline: boolean) => act(async () => {
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(isOnline);
    window.dispatchEvent(new Event(isOnline ? "online" : "offline"));
});
