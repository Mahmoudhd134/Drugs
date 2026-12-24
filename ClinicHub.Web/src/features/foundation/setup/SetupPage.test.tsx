import {describe, expect, test} from "vitest";
import {act, screen, waitFor, within} from "@testing-library/react";
import {
    aPlace,
    failsAt,
    missesPrices,
    read,
    reads,
    renderFoundation,
    saysForms,
    saysPrintouts,
    saysServices,
    SETUP_TEXTS,
    tabStops,
} from "../../../test/pages/foundation.tsx";
import {PageTop} from "../../../ui/frame/PageTop.tsx";
import {AnnouncedLines} from "../contract/AnnouncedLines.tsx";
import type {PartPage} from "../contract/partPage.ts";
import type {Announced, ReadPlace, SetupLineState} from "../contract/places.ts";
import {useBackToSetup} from "../contract/useBackToSetup.ts";
import i18n from "../../../i18n";

// The setup page and a place on a screen, with example modules: docs/features/foundation/tech.md "In the SPA", "Places" and
// "Mechanisms" (`AnnouncedLines`, `useBackToSetup`), business.md «شاشات العيادة التجريبية» and «الرسائل التي تظهر للمستخدم».

const main = () => screen.getByRole("main");
const items = () => within(main()).queryAllByRole("listitem");
const lineOf = (name: string) => {
    const line = items().find(item => read(item.textContent).startsWith(name));
    if (!line) throw new Error(`No line "${name}": ${items().map(item => read(item.textContent)).join(" | ")}`);
    return line;
};

const SAID = {
    ar: {services: "8 خدمات", forms: "3 نماذج", printouts: "4 مطبوعات", unpriced: "2 بلا سعر", heading: "ما تقوله الأجزاء"},
    en: {services: "8 services", forms: "3 forms", printouts: "4 printouts", unpriced: "2 without a price", heading: "What the parts say"},
};

/** A screen of a module that shows the place, with a heading over it. */
const screenWith = (ask: ReadPlace<SetupLineState>, heading: string): PartPage => ({
    part: "clinicToday", path: "/example",
    element: <AnnouncedLines heading={heading} read={ask} show={({state}) => i18n.t(state.key, {...state.values})}/>,
});

describe.each(["ar", "en"] as const)("what the modules announce, on a screen (%s) @area:access", lang => {
    const t = SETUP_TEXTS[lang];
    const said = SAID[lang];
    const [, , services, forms, , printouts] = t.lines;
    const open = async (where: "the setup page" | "a module's screen", ask: ReadPlace<SetupLineState>) =>
        where === "the setup page" ? renderFoundation({lang, readLines: ask})
            : renderFoundation({lang, route: "/example", pages: [screenWith(ask, said.heading)]});

    test("the line of an example module is the third, with its sentence, whatever the order of the answers @PLACE-001", async () => {
        await open("the setup page", aPlace(saysPrintouts, saysServices).ask);
        await waitFor(() => expect(read(items()[2].textContent)).toBe(services + said.services));
        expect(read(items()[5].textContent)).toBe(printouts + said.printouts);
        // The others keep their names and nothing else
        expect([0, 1, 3, 4, 6].map(at => read(items()[at].textContent))).toEqual([0, 1, 3, 4, 6].map(at => t.lines[at]));
    });

    test("what is still missing stands on the line too, after its sentence; a line that misses nothing has its sentence alone @PLACE-043", async () => {
        await open("the setup page", aPlace(missesPrices, saysPrintouts).ask);
        await waitFor(() => expect(read(items()[2].textContent)).toContain(said.services));
        const line = read(items()[2].textContent);
        expect(line.startsWith(services + said.services), line).toBe(true);
        expect(line.endsWith(said.unpriced), line).toBe(true);
        expect(read(items()[5].textContent)).toBe(printouts + said.printouts);
    });

    test("on a module's own screen only what is announced stands, in the fixed order, under its heading @PLACE-001", async () => {
        await open("a module's screen", aPlace(saysPrintouts, saysForms, saysServices).ask);
        expect(await screen.findByRole("heading", {name: said.heading})).toBeInTheDocument();
        expect(items().map(item => read(item.textContent))).toEqual([services + said.services, forms + said.forms, printouts + said.printouts]);
    });

    test("nobody announces: no line, no heading and no room on a module's screen @PLACE-003", async () => {
        const {ask} = aPlace();
        const page: PartPage = {...screenWith(ask, said.heading), element: <div data-testid="place">{screenWith(ask, said.heading).element}</div>};
        await renderFoundation({lang, route: "/example", pages: [page]});
        await waitFor(() => expect(screen.getByTestId("place")).toBeEmptyDOMElement());
        expect(ask).toHaveBeenCalled();
    });

    test("nobody announces: the setup page has the seven names and nothing more @PLACE-003", async () => {
        const {ask} = aPlace();
        await open("the setup page", ask);
        await waitFor(() => expect(ask).toHaveBeenCalled());
        await act(async () => undefined);
        expect(items().map(item => read(item.textContent))).toEqual(t.lines);
        expect(screen.queryByText(t.failed)).not.toBeInTheDocument();
    });

    test.each(["the setup page", "a module's screen"] as const)(
        "%s: a part that failed says so, and «try again» asks that part alone; the others aren't touched @PLACE-005", async where => {
            const place = aPlace(saysServices, saysForms, failsAt("printouts"));
            place.later.set("printouts", saysPrintouts);
            const {user} = await open(where, place.ask);
            const failed = await screen.findByText(t.failed);
            expect(lineOf(printouts)).toContainElement(failed);
            expect(screen.getAllByText(t.failed)).toHaveLength(1);
            const [servicesLine, formsLine] = [lineOf(services), lineOf(forms)];
            expect([servicesLine, formsLine].map(line => read(line.textContent))).toEqual([services + said.services, forms + said.forms]);

            // Heard alone, the button says whose part it is
            const again = within(lineOf(printouts)).getByRole("button", {name: reads(`${t.tryAgain}: ${printouts}`)});
            expect(read(again.textContent)).toBe(t.tryAgain);
            await user.click(again);

            await waitFor(() => expect(read(lineOf(printouts).textContent)).toBe(printouts + said.printouts));
            expect(place.asked()).toEqual(["all", "printouts"]);
            expect(screen.queryByText(t.failed)).not.toBeInTheDocument();
            expect(lineOf(services), "the same line, not drawn again").toBe(servicesLine);
            expect(lineOf(forms)).toBe(formsLine);
            expect([servicesLine, formsLine].map(line => read(line.textContent))).toEqual([services + said.services, forms + said.forms]);
            // The button is gone, the focus isn't: it is on the line that came back
            await waitFor(() => expect(lineOf(printouts)).toHaveFocus());
        });

    test("the setup page when nothing could be read: the names stay, said once above them, and «try again» asks for all @PLACE-036", async () => {
        const place = aPlace(saysServices);
        place.ask.mockRejectedValueOnce(new Error("example fault"));
        const {user} = await open("the setup page", place.ask);
        const failed = await screen.findByText(t.failed);
        expect(screen.getAllByText(t.failed)).toHaveLength(1);
        expect(items().map(item => read(item.textContent))).toEqual(t.lines);
        expect(failed.compareDocumentPosition(items()[0]) & Node.DOCUMENT_POSITION_FOLLOWING, "above the names").toBeTruthy();

        await user.click(within(main()).getByRole("button", {name: reads(t.tryAgain)}));
        await waitFor(() => expect(read(items()[2].textContent)).toBe(services + said.services));
        expect(place.asked()).toEqual(["all", "all"]);
        expect(screen.queryByText(t.failed)).not.toBeInTheDocument();
        // The whole place came back, no line of it: the page's heading
        await waitFor(() => expect(screen.getByRole("heading", {name: t.setup})).toHaveFocus());
    });

    test("the setup page when nothing could be read, twice: it goes on saying so, once, and the focus stays on the button @PLACE-036 @PLACE-037", async () => {
        const place = aPlace(saysServices);
        place.ask.mockRejectedValue(new Error("example fault"));
        const {user} = await open("the setup page", place.ask);
        await user.click(await within(main()).findByRole("button", {name: reads(t.tryAgain)}));
        await waitFor(() => expect(place.asked()).toEqual(["all", "all"]));
        await waitFor(() => expect(within(main()).getByRole("button", {name: reads(t.tryAgain)})).toHaveFocus());
        expect(screen.getAllByText(t.failed)).toHaveLength(1);
        expect(items().map(item => read(item.textContent))).toEqual(t.lines);
    });

    test("a module's screen when nothing could be read: said once, «try again» asks for all, and the focus is never lost @PLACE-044", async () => {
        const place = aPlace(saysPrintouts, saysServices);
        place.ask.mockRejectedValueOnce(new Error("example fault")).mockRejectedValueOnce(new Error("example fault"));
        const {user} = await open("a module's screen", place.ask);
        const again = () => within(main()).getByRole("button", {name: reads(t.tryAgain)});
        expect(await screen.findByText(t.failed)).toBeInTheDocument();
        expect(items()).toEqual([]);

        await user.click(again());
        await waitFor(() => expect(place.asked()).toEqual(["all", "all"]));
        await waitFor(() => expect(again()).toHaveFocus());
        expect(screen.getAllByText(t.failed), "it failed again").toHaveLength(1);

        await user.click(again());
        await waitFor(() => expect(items().map(item => read(item.textContent))).toEqual([services + said.services, printouts + said.printouts]));
        expect(place.asked()).toEqual(["all", "all", "all"]);
        expect(screen.queryByText(t.failed)).not.toBeInTheDocument();
        await waitFor(() => expect(screen.getByRole("heading", {name: said.heading})).toHaveFocus());
    });

    test("a part that is gone when it is asked again: the focus goes to the heading over the place @PLACE-037", async () => {
        const place = aPlace(saysServices, failsAt("printouts"));
        const {user} = await open("a module's screen", place.ask);
        const again = await screen.findByRole("button", {name: reads(`${t.tryAgain}: ${printouts}`)});
        place.ask.mockResolvedValueOnce([]);
        await user.click(again);
        await waitFor(() => expect(items().map(item => read(item.textContent))).toEqual([services + said.services]));
        await waitFor(() => expect(screen.getByRole("heading", {name: said.heading})).toHaveFocus());
    });

    test("whoever went on to something else while a part is asked again stays there @PLACE-037", async () => {
        const place = aPlace(saysServices, failsAt("printouts"));
        const {user} = await open("the setup page", place.ask);
        const again = await screen.findByRole("button", {name: reads(`${t.tryAgain}: ${printouts}`)});
        type Answer = Awaited<ReturnType<typeof place.ask>>;
        let answer: (said: Answer) => void = () => undefined;
        place.ask.mockReturnValueOnce(new Promise(resolve => {
            answer = resolve;
        }));
        await user.click(again);
        const more = screen.getByRole("button", {name: reads(t.moreOptions)});
        act(() => more.focus());
        await act(async () => answer([saysPrintouts]));
        await waitFor(() => expect(read(lineOf(printouts).textContent)).toBe(printouts + said.printouts));
        await act(async () => {
            await new Promise(resolve => setTimeout(resolve, 50));
        });
        expect(more).toHaveFocus();
    });

    test("a part that fails again keeps saying so, with its button @PLACE-005", async () => {
        const place = aPlace(saysServices, failsAt("printouts"));
        const {user} = await open("the setup page", place.ask);
        await user.click(await screen.findByRole("button", {name: reads(`${t.tryAgain}: ${printouts}`)}));
        await waitFor(() => expect(place.asked()).toEqual(["all", "printouts"]));
        expect(within(lineOf(printouts)).getByText(t.failed)).toBeInTheDocument();
        await waitFor(() => expect(within(lineOf(printouts)).getByRole("button")).toHaveFocus());
        expect(read(lineOf(services).textContent)).toBe(services + said.services);
    });
});

const STAFF: Record<"ar" | "en", { people: [number, string][]; nobody: string; neverEntered: string }> = {
    ar: {people: [[1, "موظف واحد"], [2, "موظفان"], [5, "5 موظفين"], [11, "11 موظفًا"], [100, "100 موظف"]], nobody: "لا أحد يستقبل مرضى", neverEntered: "لا دخول بعد: د. هدى سالم"},
    en: {
        people: [[1, "1 staff member"], [2, "2 staff members"], [5, "5 staff members"], [11, "11 staff members"], [100, "100 staff members"]],
        nobody: "Nobody sees patients", neverEntered: "Not signed in yet: د. هدى سالم",
    },
};

// The application shows this line once it has a page (App.trialClinic.test.tsx)
describe.each(["ar", "en"] as const)("what the staff's line says (%s) @area:access", lang => {
    const [name] = SETUP_TEXTS[lang].lines;
    const said = STAFF[lang];
    const saysStaff = (count: number, isMissing = false): Announced<SetupLineState> => ({
        line: "staff", failed: false,
        answers: [{state: {key: "staffing.line.staff", values: {count}}, missing: isMissing ? {key: "staffing.line.nobodySeesPatients"} : null}],
    });

    test.each(said.people)("%d: «%s» @STF-020", async (count, sentence) => {
        await renderFoundation({lang, readLines: aPlace(saysStaff(count)).ask});
        await waitFor(() => expect(read(items()[0].textContent)).toBe(name + sentence));
    });

    test("nobody sees patients: said after the number @STF-020", async () => {
        await renderFoundation({lang, readLines: aPlace(saysStaff(5, true)).ask});
        await waitFor(() => expect(read(items()[0].textContent)).toBe(`${name}${said.people[2][1]} · ${said.nobody}`));
    });

    test("who never entered is named @STF-020", () => {
        expect(read(i18n.getFixedT(lang)("staffing.line.neverEntered", {names: "د. هدى سالم"}))).toBe(said.neverEntered);
    });
});

const ExamplePage = ({title}: { title: string }) => (
    <>
        <PageTop back={useBackToSetup()}/>
        <h1>{title}</h1>
    </>
);
const PAGES: PartPage[] = [
    {part: "services", path: "/services", element: <ExamplePage title="8 services"/>},
    {part: "changeHistory", path: "/changes", element: <ExamplePage title="Every change"/>},
];

describe.each(["ar", "en"] as const)("a page on a line of the setup page (%s) @area:access", lang => {
    const t = SETUP_TEXTS[lang];
    const [services, changes] = [t.lines[2], t.more[6]];
    const more = () => screen.getByRole("button", {name: t.moreOptions});
    const line = (name: string) => within(main()).getByRole("link", {name: reads(name)});
    const menuItem = () => within(screen.getAllByRole("navigation")[0]).getByRole("link", {name: t.setup});

    test.each([
        ["one of the seven", services, "/services", "8 services"],
        ["one behind “More options”", changes, "/changes", "Every change"],
    ])("%s opens its page, and back is the same place: how far, «more options» and the line @PLACE-022", async (_which, name, path, title) => {
        const {user, location, scroll} = await renderFoundation({lang, pages: PAGES});
        await user.click(more());
        scroll.to(640);
        await user.click(line(name));

        expect(await screen.findByRole("heading", {level: 1, name: title})).toBeInTheDocument();
        expect(location().pathname).toBe(path);
        expect(scroll.top(), "a new page starts at its top").toBe(0);
        expect(menuItem(), "the page belongs to the setup").toHaveAttribute("aria-current", "page");

        await user.click(line(t.setup));
        expect(await screen.findByRole("heading", {level: 1, name: t.setup})).toBeInTheDocument();
        expect(location().pathname).toBe("/setup");
        expect(scroll.top()).toBe(640);
        expect(more()).toHaveAttribute("aria-expanded", "true");
        expect(items().map(item => read(item.textContent))).toEqual([...t.lines, ...t.more]);
        expect(line(name)).toHaveFocus();
    });

    test("the browser's own back is the same place too @PLACE-022", async () => {
        const {user, router, scroll} = await renderFoundation({lang, pages: PAGES});
        await user.click(more());
        scroll.to(320);
        await user.click(line(changes));
        await screen.findByRole("heading", {level: 1, name: "Every change"});
        await act(async () => router!.navigate(-1));
        expect(await screen.findByRole("heading", {level: 1, name: t.setup})).toBeInTheDocument();
        expect(scroll.top()).toBe(320);
        expect(more()).toHaveAttribute("aria-expanded", "true");
        expect(line(changes)).toHaveFocus();
    });

    test("opened again from the menu, the setup page starts at its top, «more options» closed @PLACE-022", async () => {
        const {user, scroll} = await renderFoundation({lang, pages: PAGES});
        await user.click(more());
        scroll.to(640);
        await user.click(line(services));
        await screen.findByRole("heading", {level: 1, name: "8 services"});
        await user.click(menuItem());
        expect(await screen.findByRole("heading", {level: 1, name: t.setup})).toBeInTheDocument();
        expect(scroll.top()).toBe(0);
        expect(more()).toHaveAttribute("aria-expanded", "false");
    });

    test("a page opened by its address: back opens the setup page @PLACE-022", async () => {
        const {user, location} = await renderFoundation({lang, route: "/services", pages: PAGES});
        await user.click(line(t.setup));
        expect(await screen.findByRole("heading", {level: 1, name: t.setup})).toBeInTheDocument();
        expect(location().pathname).toBe("/setup");
    });

    test("what has no page is text: nothing to press, and Tab stops only at what has one @PLACE-023", async () => {
        const {user} = await renderFoundation({lang, pages: PAGES});
        await user.click(more());

        const [menu] = screen.getAllByRole("navigation");
        const plain = [
            ...within(menu).getAllByRole("listitem").filter(item => read(item.textContent) !== t.setup),
            ...items().filter(item => ![services, changes].includes(read(item.textContent))),
        ];
        expect(plain.map(item => read(item.textContent))).toEqual([
            ...t.menu.slice(0, 4), ...t.lines.filter(name => name !== services), ...t.more.filter(name => name !== changes),
        ]);
        for (const item of plain) {
            expect(item.querySelector("a, button, [role], [aria-disabled], [tabindex='0']"), read(item.textContent)).toBeNull();
        }

        act(() => (document.activeElement as HTMLElement).blur());
        const stops = await tabStops(user);
        // The last one is the phone's bar, which the browser shows instead of the first menu
        expect(stops).toEqual([t.skip, t.setup, services, t.moreOptions, changes, t.moreOfMenu]);
    });
});
