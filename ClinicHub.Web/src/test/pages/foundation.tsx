import {useState} from "react";
import {act} from "@testing-library/react";
import type {UserEvent} from "@testing-library/user-event";
import {Outlet, Route, Routes} from "react-router-dom";
import type {Permission} from "../../features/access/permissions.ts";
import type {PartPage} from "../../features/foundation/contract/partPage.ts";
import type {SetupLine} from "../../features/foundation/contract/parts.ts";
import type {Announced, ReadPlace, SetupLineState} from "../../features/foundation/contract/places.ts";
import {ClinicFrame} from "../../features/foundation/frame/ClinicFrame.tsx";
import type {LookSource} from "../../features/foundation/look/useAppliedLook.ts";
import {SetupPage} from "../../features/foundation/setup/SetupPage.tsx";
import i18n from "../../i18n";
import type {LanguageCode} from "../../i18n/languages.ts";
import type {Press} from "../../ui/types.ts";
import {vi} from "vitest";
import {installLayout} from "../layout.ts";
import {renderWithProviders} from "../render.tsx";

/*
 * A trial clinic's frame and setup page with pages and sentences of example modules (docs/features/foundation/tech.md "In the
 * SPA" and "Places"). The application itself has no such module: `startApp` shows what it has.
 */

/** The names, written out from the business document (foundation/business.md) and `locales`: never imported. */
export const SETUP_TEXTS = {
    ar: {
        menu: ["قائمة اليوم", "المرضى", "الخزنة", "العيادة اليوم", "إعداد العيادة"],
        lines: [
            "الموظفون ووظائفهم", "أوقات عمل الأطباء", "الخدمات والأسعار", "النماذج", "طرق العمل وعنوان العيادة", "المطبوعات",
            "الأدوية والبروتوكولات والتشخيصات",
        ],
        more: [
            "قواعد التحصيل", "الرسائل وصفحة الحجز", "الفروع والنسب", "شكل العيادة", "استيراد المرضى", "تنزيل البيانات وسجل الاطلاع",
            "سجل التغييرات", "ميزات أخرى",
        ],
        setup: "إعداد العيادة", moreOptions: "خيارات أكثر", currentPages: "الصفحات الحالية", skip: "اذهب إلى المحتوى", moreOfMenu: "المزيد",
        failed: "لم نستطع عرض هذا الجزء", tryAgain: "حاول مرة أخرى",
        prescription: "الروشتة", protocols: "البروتوكولات", drugs: "الأدوية", noPermission: "لا توجد صلاحية",
    },
    en: {
        menu: ["Today's list", "Patients", "Cash", "The clinic today", "Clinic setup"],
        lines: [
            "Staff and their jobs", "Doctors' hours", "Services and prices", "Forms", "How we work and clinic address", "Printouts",
            "Drugs, protocols and diagnoses",
        ],
        more: [
            "Payment rules", "Messages and booking page", "Branches and doctors' shares", "Clinic look", "Patient import",
            "Data download and access history", "Change history", "More features",
        ],
        setup: "Clinic setup", moreOptions: "More options", currentPages: "Current pages", skip: "Go to the content", moreOfMenu: "More",
        failed: "We couldn't show this part", tryAgain: "Try again",
        prescription: "Prescription", protocols: "Protocols", drugs: "Drugs", noPermission: "No permission",
    },
} satisfies Record<LanguageCode, unknown>;

const MARKS = /[\u200e\u200f\u061c\u2066-\u2069]/g;
/** A text as it is read: without the marks that only set its direction. */
export const read = (text: string | null | undefined) => (text ?? "").replace(MARKS, "").replace(/\s+/g, " ").trim();
/** For a role's `name` or a text, whatever direction marks stand in it. */
export const reads = (text: string) => (actual: string) => read(actual) === text;

/** What the example modules say, in their own texts. */
const SENTENCES = {
    ar: {services: "{{count}} خدمات", forms: "{{count}} نماذج", printouts: "{{count}} مطبوعات", unpriced: "{{count}} بلا سعر"},
    en: {services: "{{count}} services", forms: "{{count}} forms", printouts: "{{count}} printouts", unpriced: "{{count}} without a price"},
};
export const saysServices: Announced<SetupLineState> = {line: "services", failed: false, answers: [{state: {key: "example.services", values: {count: 8}}}]};
export const saysForms: Announced<SetupLineState> = {line: "forms", failed: false, answers: [{state: {key: "example.forms", values: {count: 3}}}]};
export const saysPrintouts: Announced<SetupLineState> = {line: "printouts", failed: false, answers: [{state: {key: "example.printouts", values: {count: 4}}}]};
/** `saysServices`, and what is still missing there. */
export const missesPrices: Announced<SetupLineState> = {
    line: "services", failed: false, answers: [{state: {key: "example.services", values: {count: 8}}, missing: {key: "example.unpriced", values: {count: 2}}}],
};
export const failsAt = (line: SetupLine): Announced<SetupLineState> => ({line, failed: true, answers: []});

/** A place where these announce; what a line says when it is asked again is put into `later`. */
export const aPlace = (...registered: Announced<SetupLineState>[]) => {
    const later = new Map<SetupLine, Announced<SetupLineState>>();
    const ask = vi.fn<ReadPlace<SetupLineState>>(async only =>
        only === undefined ? registered : registered.filter(({line}) => line === only).map(entry => later.get(only) ?? entry));
    return {ask, later, /** The questions so far: `all`, or one line. */ asked: () => ask.mock.calls.map(([only]) => only ?? "all")};
};

type FoundationOptions = {
    lang?: LanguageCode;
    route?: string;
    pages?: readonly PartPage[];
    links?: readonly { path: string; label: string }[];
    retry?: Press;
    readLines?: ReadPlace<SetupLineState>;
    /** The clinic, the person and what the answers say of the look; else clinic 1 "Trial 1", which chose none. */
    source?: Partial<LookSource>;
    /** The person's; all unless said. */
    permissions?: readonly Permission[];
};

/** The frame with `/setup` and the pages of `pages`, as the application's routes hold them. `tell` brings newer answers about the look. */
export const renderFoundation = async ({lang = "ar", route = "/setup", pages = [], links = [], retry, readLines, source, permissions}: FoundationOptions = {}) => {
    const scroll = installLayout();
    for (const [code, example] of Object.entries(SENTENCES)) i18n.addResourceBundle(code, "translation", {example}, true, true);
    const first: LookSource = {clinicId: 1, clinicName: "Trial 1", personId: 1, answers: [{type: "clinic"}], ...source};
    let change: (next: Partial<LookSource>) => void = () => undefined;
    const Clinic = () => {
        const [look, setLook] = useState(first);
        change = next => setLook(now => ({...now, ...next}));
        return <ClinicFrame key={look.clinicId} look={look} person="Mona Said" account={[]} pages={pages}><Outlet/></ClinicFrame>;
    };
    const rendered = await renderWithProviders((
        <Routes>
            <Route element={<Clinic/>}>
                <Route path="setup" element={<SetupPage pages={pages} currentPages={{links, retry}} readLines={readLines}/>}/>
                {pages.map(({path, element}) => <Route key={path} path={`${path.slice(1)}/*`} element={element}/>)}
            </Route>
        </Routes>
    ), {lang, route, dataRouter: true, user: {permissions}});
    return {...rendered, scroll, tell: async (next: Partial<LookSource>) => act(async () => change(next))};
};

/** The words of everything Tab stops at from here on, in order, until it leaves the page. */
export const tabStops = async (user: UserEvent) => {
    const stops: string[] = [];
    for (let i = 0; i < 60; i++) {
        await user.tab();
        const {activeElement} = document;
        if (!activeElement || activeElement === document.body) return stops;
        stops.push(read(activeElement.textContent));
    }
    throw new Error(`Tab never leaves the page: ${stops.join(" | ")}`);
};
