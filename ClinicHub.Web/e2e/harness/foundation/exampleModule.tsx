import {useTranslation} from "react-i18next";
import i18n from "../../../src/i18n/index.ts";
import type {PartPage} from "../../../src/features/foundation/contract/partPage.ts";
import type {SetupLine} from "../../../src/features/foundation/contract/parts.ts";
import type {Announced, ReadPlace, SetupLineState} from "../../../src/features/foundation/contract/places.ts";
import {useBackToSetup} from "../../../src/features/foundation/contract/useBackToSetup.ts";
import {PageTop} from "../../../src/ui/frame/PageTop.tsx";
import {ExampleScreen} from "./ExampleScreen.tsx";

/*
 * Example modules, as a module of the clinic would be: their own texts, what they announce on their line of the setup page,
 * and the page they hang on it. The answers are the page's own memory; there is no API.
 */

i18n.addResourceBundle("en", "translation", {example: {
    services: "{{count}} services", forms: "{{count}} forms", printouts: "{{count}} printouts", noPrices: "2 without a price",
}});
i18n.addResourceBundle("ar", "translation", {example: {
    services: "{{count}} خدمات", forms: "{{count}} نماذج", printouts: "{{count}} مطبوعات", noPrices: "2 بلا سعر",
}});

const params = new URLSearchParams(window.location.search);
const listOf = (name: string, otherwise: string) => (params.get(name) ?? otherwise).split(",").filter(Boolean);
/** Who announces, in the order they were registered. */
const announcing = listOf("announce", "services");
/** Who can't answer: the first time, or always. `all`: the whole place can't be read. */
const failing = listOf("fail", "");
const failsAlways = params.get("again") === "fail";
const wait = Number(params.get("wait") ?? 0);

const SAYS: Partial<Record<string, { line: SetupLine; answer: SetupLineState }>> = {
    services: {line: "services", answer: {state: {key: "example.services", values: {count: 8}}, missing: params.has("missing") ? {key: "example.noPrices"} : null}},
    forms: {line: "forms", answer: {state: {key: "example.forms", values: {count: 3}}}},
    printouts: {line: "printouts", answer: {state: {key: "example.printouts", values: {count: 4}}}},
};

/** What was asked, for a test: `all`, or the line. */
export const asked: string[] = [];

/** A reader for one screen: each line that fails does so the first time it is asked there. */
export const createReader = (): ReadPlace<SetupLineState> => {
    const failed = new Set<string>();
    let hasFailedWhole = false;
    return async only => {
        asked.push(only ?? "all");
        document.documentElement.dataset.asked = asked.join(" ");
        const failsWhole = only === undefined && failing.includes("all") && (failsAlways || !hasFailedWhole);
        await new Promise(done => window.setTimeout(done, wait));
        if (failsWhole) {
            hasFailedWhole = true;
            throw new Error("The example place can't be read");
        }
        return announcing.flatMap((name): Announced<SetupLineState>[] => {
            const says = SAYS[name];
            if (!says || (only && says.line !== only)) return [];
            const isFailed = failing.includes(name) && (failsAlways || only === undefined || !failed.has(name));
            if (isFailed) failed.add(name);
            return [{line: says.line, answers: isFailed ? [] : [says.answer], failed: isFailed}];
        });
    };
};

const ServicesPage = () => {
    const {t} = useTranslation();
    return (
        <>
            <PageTop back={useBackToSetup()}/>
            <div className="mx-auto flex w-full max-w-form flex-col gap-3 rounded-surface bg-surface p-4 shadow-raised">
                <h1 className="text-title font-strong">{t("parts.services")}</h1>
                <p>{t("example.services", {count: 8})}</p>
            </div>
        </>
    );
};

export const PAGES: readonly PartPage[] = [
    {part: "services", path: "/services", element: <ServicesPage/>},
    {part: "clinicToday", path: "/example", element: <ExampleScreen createReader={createReader}/>},
    // One behind "More options", to come back from
    {part: "changeHistory", path: "/changes", element: <ServicesPage/>},
];
