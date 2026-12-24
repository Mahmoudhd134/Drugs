import {act, fireEvent, screen, waitFor, within} from "@testing-library/react";
import type {UserEvent} from "@testing-library/user-event";
import {useState} from "react";
import {afterEach, describe, expect, test, vi} from "vitest";
import {anAnswer, leaveWithMouse, nextPress, plain, said, show, stopClock} from "../../test/testUi.tsx";
import {EmptyBlock} from "../block/EmptyBlock.tsx";
import {ErrorBlock} from "../block/ErrorBlock.tsx";
import {Button} from "../button/Button.tsx";
import {Loading} from "../placeholder/Loading.tsx";
import {Placeholder} from "../placeholder/Placeholder.tsx";
import type {Outcome} from "../types.ts";
import {Line} from "./Line.tsx";
import {List} from "./List.tsx";
import type {LineProps} from "./types.ts";

// The list and its line: docs/design/ui-parts.md, docs/design/clinic-ui/reference/pages.md L11 to L18, access.md X6 and X7.
// What css does (a press beside the name, columns, rows, the bar of the open line) and the guard:
// e2e/ui-parts/list.spec.ts. By touch: List.touch.test.tsx.

const LABEL = "مرضى اليوم";
const PEOPLE = ["علي حسن", "منى سعيد", "سارة محمود", "كريم عادل"];
const ENTER = "أدخل";
const nothing = () => undefined;

const list = () => screen.getByRole("list", {name: LABEL});
const lines = () => within(list()).getAllByRole("listitem");
const lineOf = (name: string) => {
    const line = lines().find(one => plain(one.textContent).includes(name));
    if (!line) throw new Error(`No line of ${name}`);
    return line;
};
const names = () => lines().map(line => PEOPLE.concat("دينا رضا").find(name => plain(line.textContent).includes(name)));
/** Whose line the focus is in; none when it is anywhere else. */
const focusedLine = () => {
    const line = document.activeElement?.closest("li");
    return line && list().contains(line) ? names()[lines().indexOf(line)] : undefined;
};
const button = (name: string) => screen.getByRole("button", {name: said(name)});
/** A press of its own, not the second of a double one: without a layout the place of the one before is every place. */
const press = async (user: UserEvent, element: Element) => {
    leaveWithMouse();
    nextPress();
    await user.click(element);
};

/** People, each with what `each` gives the line, between two buttons of the page. */
const showPeople = (each: (name: string) => Partial<LineProps>, people = PEOPLE) => show(
    <>
        <Button onPress={nothing}>قبل</Button>
        <List label={LABEL}>{people.map(name => <Line key={name} id={name} name={name} {...each(name)}/>)}</List>
        <Button onPress={nothing}>بعد</Button>
    </>);

describe("List @area:ux", () => {
    test("a reader hears a list with its name and as many lines as there are, each with its whole name @PART-286", async () => {
        await showPeople(name => ({mark: 5, facts: ["متابعة"], state: "وصل", act: {label: ENTER, name: `${ENTER} ${name}`, onPress: nothing}}));
        expect(lines()).toHaveLength(4);
        expect(names()).toEqual(PEOPLE);
    });

    test.each([
        ["lines that open something", () => ({open: {onPress: () => "opened" as const}})],
        ["lines that lead to a page", (name: string) => ({open: {href: `#${name}`}})],
        ["lines that only have an act", (name: string) => ({act: {label: ENTER, name: `${ENTER} ${name}`, onPress: nothing}})],
    ] as [string, (name: string) => Partial<LineProps>][])("%s: one stop for Tab; up and down go from line to line, Home and End to the first and last @PART-286", async (_what, each) => {
        const {user} = await showPeople(each);
        await user.tab();
        expect(button("قبل")).toHaveFocus();
        await user.tab();
        expect(focusedLine()).toBe("علي حسن");
        for (const [key, name] of [
            ["ArrowDown", "منى سعيد"], ["ArrowDown", "سارة محمود"], ["ArrowUp", "منى سعيد"], ["End", "كريم عادل"], ["ArrowDown", "كريم عادل"],
            ["Home", "علي حسن"], ["ArrowUp", "علي حسن"], ["ArrowDown", "منى سعيد"],
        ]) {
            await user.keyboard(`{${key}}`);
            expect(focusedLine(), key).toBe(name);
        }
    });

    test("a list that was empty: the first line that comes is its stop @PART-286", async () => {
        const page = (people: string[]) => <><Button onPress={nothing}>قبل</Button><List label={LABEL}>{people.map(name => <Line key={name} id={name} name={name} open={{onPress: () => "opened"}}/>)}</List></>;
        const {user, again} = await show(page([]));
        again(page(PEOPLE));
        await user.tab();
        await user.tab();
        expect(focusedLine()).toBe("علي حسن");
        await user.tab();
        expect(focusedLine(), "one stop").toBeUndefined();
    });

    test("Tab goes on from a line into its own buttons and then out of the list; back it comes to the same line @PART-286", async () => {
        const {user} = await showPeople(name => ({
            open: {onPress: () => "opened"}, act: {label: ENTER, name: `${ENTER} ${name}`, onPress: nothing}, menu: [{id: "print", label: "اطبع التذكرة", onPress: nothing}],
        }));
        await user.tab();
        await user.tab();
        await user.keyboard("{ArrowDown}{ArrowDown}");
        expect(button("سارة محمود")).toHaveFocus();
        await user.tab();
        expect(button(`${ENTER} سارة محمود`)).toHaveFocus();
        await user.tab();
        expect(button("خيارات أكثر: سارة محمود")).toHaveFocus();
        await user.tab();
        expect(button("بعد"), "out of the list, past the lines after it").toHaveFocus();
        await user.tab({shift: true});
        expect(focusedLine()).toBe("سارة محمود");
    });

    test("up and down go on from a line's own button too; on the button of its menu they open the menu @PART-286", async () => {
        const {user} = await showPeople(name => ({
            open: {onPress: () => "opened"}, act: {label: ENTER, name: `${ENTER} ${name}`, onPress: nothing}, menu: [{id: "print", label: "اطبع التذكرة", onPress: nothing}],
        }));
        act(() => button(`${ENTER} منى سعيد`).focus());
        await user.keyboard("{ArrowDown}");
        expect(button("سارة محمود")).toHaveFocus();
        act(() => button(`${ENTER} سارة محمود`).focus());
        await user.keyboard("{ArrowUp}");
        expect(button("منى سعيد")).toHaveFocus();
        act(() => button("خيارات أكثر: منى سعيد").focus());
        await user.keyboard("{ArrowDown}");
        expect(await screen.findByRole("menuitem", {name: "اطبع التذكرة"})).toBeInTheDocument();
    });

    test("lines without buttons of their own: Tab goes in once and out again @PART-286", async () => {
        const {user} = await showPeople(() => ({open: {onPress: () => "opened"}}));
        await user.tab();
        await user.tab();
        expect(focusedLine()).toBe("علي حسن");
        await user.tab();
        expect(button("بعد")).toHaveFocus();
    });
});

describe("A line that opens something @area:ux", () => {
    const showOpening = async () => {
        const onOpen = vi.fn<(name: string) => Outcome>(() => "opened");
        const shown = await showPeople(name => ({facts: ["متابعة"], state: "وصل", open: {onPress: () => onOpen(name)}}));
        return {...shown, onOpen};
    };

    test.each([
        ["its name", async (user: UserEvent) => press(user, button("منى سعيد"))],
        ["Enter", async (user: UserEvent) => {
            await user.tab();
            await user.tab();
            await user.keyboard("{ArrowDown}{Enter}");
        }],
    ])("the name is its button; by %s it opens, once, and no other line does @PART-287", async (_way, open) => {
        const {user, onOpen} = await showOpening();
        expect(plain(button("منى سعيد").textContent)).toBe("منى سعيد");
        await open(user);
        expect(onOpen.mock.calls).toEqual([["منى سعيد"]]);
    });

    test.each([
        ["the mouse", async (user: UserEvent) => {
            leaveWithMouse();
            await user.click(button("منى سعيد"));
        }],
        ["Enter", async (user: UserEvent) => user.keyboard("{Enter}")],
    ])("a second press on the name within half a second, by %s, opens nothing again; a later one does @PART-287", async (_way, pressIt) => {
        const clock = stopClock();
        const {user, onOpen} = await showOpening();
        act(() => button("منى سعيد").focus());
        await pressIt(user);
        await clock.pass(450);
        await pressIt(user);
        expect(onOpen.mock.calls).toEqual([["منى سعيد"]]);
        await clock.pass(100);
        await pressIt(user);
        expect(onOpen.mock.calls).toEqual([["منى سعيد"], ["منى سعيد"]]);
    });

    /** The links that were pressed, and whether the browser was left to follow them; it goes nowhere here. */
    const pressedLinks = () => {
        const seen: [href: string | null, followed: boolean][] = [];
        const look = (event: Event) => {
            const link = (event.target as Element).closest("a");
            if (link) seen.push([link.getAttribute("href"), !event.defaultPrevented]);
            event.preventDefault();
        };
        window.addEventListener("click", look);
        stopLooking = () => window.removeEventListener("click", look);
        return seen;
    };
    let stopLooking = nothing as () => void;
    afterEach(() => stopLooking());
    const showLinks = () => showPeople(name => ({facts: ["متابعة"], open: {href: `/patients/${PEOPLE.indexOf(name) + 1}`}}));
    const link = () => screen.getByRole("link", {name: said("منى سعيد")});

    test.each([
        ["its name", async (user: UserEvent) => press(user, link())],
        ["Enter", async (user: UserEvent) => {
            await user.tab();
            await user.tab();
            await user.keyboard("{ArrowDown}{Enter}");
        }],
    ])("the name is its link; by %s it is followed once @PART-287", async (_way, open) => {
        const {user} = await showLinks();
        const seen = pressedLinks();
        await open(user);
        expect(seen).toEqual([["/patients/2", true]]);
    });

    test("a press on the link with Ctrl is left to the browser, which opens a new tab @PART-287", async () => {
        await showLinks();
        const seen = pressedLinks();
        expect(link()).toHaveAttribute("href", "/patients/2");
        fireEvent.click(link(), {ctrlKey: true});
        expect(seen).toEqual([["/patients/2", true]]);
    });

    test("what it opens takes a while: the name works until then and a press on it does nothing, while another line can be opened @PART-287", async () => {
        const answer = anAnswer();
        const onOpen = vi.fn((name: string) => name === "منى سعيد" ? answer.promise : "opened" as const);
        const {user} = await showPeople(name => ({open: {onPress: () => onOpen(name)}}));
        await press(user, button("منى سعيد"));
        expect(button("منى سعيد")).toHaveAttribute("aria-busy", "true");
        await press(user, button("منى سعيد"));
        await press(user, button("سارة محمود"));
        expect(onOpen.mock.calls).toEqual([["منى سعيد"], ["سارة محمود"]]);
        await answer.come("opened");
        expect(button("منى سعيد")).not.toHaveAttribute("aria-busy", "true");
        await press(user, button("منى سعيد"));
        expect(onOpen).toHaveBeenCalledTimes(3);
    });

    test("a page that goes there itself is told of a plain press, once within half a second; with Ctrl it stays the browser's @PART-287", async () => {
        const clock = stopClock();
        const onNavigate = vi.fn();
        const {user} = await showPeople(name => ({open: {href: `/patients/${PEOPLE.indexOf(name) + 1}`, onNavigate}}));
        const seen = pressedLinks();
        await user.click(link());
        await clock.pass(450);
        leaveWithMouse();
        await user.click(link());
        expect(onNavigate.mock.calls).toEqual([["/patients/2"]]);
        await clock.pass(100);
        leaveWithMouse();
        await user.click(link());
        expect(onNavigate).toHaveBeenCalledTimes(2);
        expect(seen, "the browser follows none of them").toEqual([["/patients/2", false], ["/patients/2", false], ["/patients/2", false]]);
        fireEvent.click(link(), {ctrlKey: true});
        expect(onNavigate).toHaveBeenCalledTimes(2);
        expect(seen[seen.length - 1]).toEqual(["/patients/2", true]);
    });

    test("a line that opens nothing has no button and no link, and a press on it does nothing @PART-287", async () => {
        const {user} = await showPeople(() => ({}));
        await press(user, lineOf("منى سعيد"));
        expect(within(list()).queryAllByRole("button")).toEqual([]);
        expect(within(list()).queryAllByRole("link")).toEqual([]);
    });
});

describe("A line's own buttons @area:ux", () => {
    const showBoth = async () => {
        const [onOpen, onEnter, onPrint] = [vi.fn((): Outcome => "opened"), vi.fn(), vi.fn()];
        const shown = await showPeople(name => ({
            open: {onPress: onOpen}, act: {label: ENTER, name: `${ENTER} ${name}`, onPress: () => onEnter(name)},
            menu: [{id: "print", label: "اطبع التذكرة", onPress: () => onPrint(name)}],
        }));
        return {...shown, onOpen, onEnter, onPrint};
    };
    const mona = () => button(`${ENTER} منى سعيد`);

    test.each([
        ["the mouse", async (user: UserEvent) => user.click(mona())],
        ["Enter", async (user: UserEvent) => {
            act(() => mona().focus());
            await user.keyboard("{Enter}");
        }],
        ["Space", async (user: UserEvent) => {
            act(() => mona().focus());
            await user.keyboard(" ");
        }],
    ])("pressed by %s only its act runs; the line opens by its name @PART-288", async (_way, pressIt) => {
        // Stopped, so that the time in which a touched place is deaf ends with the test
        const clock = stopClock();
        const {user, onOpen, onEnter} = await showBoth();
        await pressIt(user);
        expect(onEnter.mock.calls).toEqual([["منى سعيد"]]);
        expect(onOpen).not.toHaveBeenCalled();
        await clock.pass(4_000);
        leaveWithMouse();
        await user.click(button("منى سعيد"));
        expect(onOpen).toHaveBeenCalledTimes(1);
        expect(onEnter).toHaveBeenCalledTimes(1);
    });

    test("its menu opens, and an item acts, without opening the line @PART-288", async () => {
        const {user, onOpen, onPrint} = await showBoth();
        await press(user, button("خيارات أكثر: منى سعيد"));
        const item = await screen.findByRole("menuitem", {name: "اطبع التذكرة"});
        expect(onOpen).not.toHaveBeenCalled();
        await press(user, item);
        await waitFor(() => expect(onPrint.mock.calls).toEqual([["منى سعيد"]]));
        expect(onOpen).not.toHaveBeenCalled();
    });
});

describe("The focus when the lines change @area:ux", () => {
    /** A list whose act takes its line away, at once or with its answer. */
    const Queue = ({start, answer, empty = "startable"}: { start: string[]; answer?: Promise<Outcome>; empty?: "startable" | "all done" | "nothing" }) => {
        const [people, setPeople] = useState(start);
        const goes = (name: string) => setPeople(now => now.filter(one => one !== name));
        return (
            <>
                <Button onPress={nothing}>قبل</Button>
                <section>
                    <h2>{LABEL}</h2>
                    {people.length > 0 ? (
                        <List label={LABEL}>{people.map(name => <Line key={name} id={name} name={name} act={{label: ENTER, name: `${ENTER} ${name}`, onPress: () => {
                            if (!answer) return goes(name);
                            return answer.then(() => goes(name));
                        }}}/>)}</List>
                    ) : empty !== "nothing" && (
                        <div data-testid="empty">
                            <EmptyBlock kind={empty === "startable" ? "first" : "allDone"} text="لا أحد ينتظر." act={empty === "startable" ? {label: "احجز لمريض", onPress: nothing} : undefined}/>
                        </div>
                    )}
                </section>
            </>
        );
    };
    const enter = async (user: UserEvent, name: string) => {
        act(() => button(`${ENTER} ${name}`).focus());
        await user.keyboard("{Enter}");
    };

    test.each((["at once", "with its answer"] as const).flatMap(when => [
        {when, what: "the first", name: "علي حسن", then: "منى سعيد"},
        {when, what: "one between", name: "سارة محمود", then: "كريم عادل"},
        {when, what: "the last", name: "كريم عادل", then: "سارة محمود"},
    ]))("$what line goes, $when: the focus is on the line of $then @PART-290", async ({when, name, then}) => {
        const answer = anAnswer();
        const {user} = await show(<Queue start={PEOPLE} answer={when === "at once" ? undefined : answer.promise}/>);
        await enter(user, name);
        if (when !== "at once") await answer.come();
        await waitFor(() => expect(names()).toEqual(PEOPLE.filter(one => one !== name)));
        await waitFor(() => expect(focusedLine()).toBe(then));
    });

    test("the line goes with its answer after the person went on: the focus stays where they are @PART-302", async () => {
        const answer = anAnswer();
        const {user} = await show(<Queue start={PEOPLE} answer={answer.promise}/>);
        await enter(user, "سارة محمود");
        act(() => button("قبل").focus());
        await answer.come();
        await waitFor(() => expect(names()).toEqual(["علي حسن", "منى سعيد", "كريم عادل"]));
        await act(async () => undefined);
        expect(button("قبل")).toHaveFocus();
    });

    test.each([["that opens something", true], ["that opens nothing", false]])("only the act of a line %s goes: the focus is on that line @PART-302", async (_what, opens) => {
        const Arrivals = () => {
            const [arrived, setArrived] = useState<string[]>([]);
            return (
                <List label={LABEL}>{PEOPLE.map(name => (
                    <Line key={name} id={name} name={name} open={opens ? {onPress: () => "opened"} : undefined}
                          act={arrived.includes(name) ? undefined : {label: ENTER, name: `${ENTER} ${name}`, onPress: () => setArrived(now => [...now, name])}}/>
                ))}</List>
            );
        };
        const {user} = await show(<Arrivals/>);
        await enter(user, "منى سعيد");
        await waitFor(() => expect(screen.queryByRole("button", {name: said(`${ENTER} منى سعيد`)})).not.toBeInTheDocument());
        await waitFor(() => expect(opens ? button("منى سعيد") : lineOf("منى سعيد")).toHaveFocus());
        expect(names()).toEqual(PEOPLE);
    });

    test.each(["startable", "all done"] as const)("the only line goes and an empty block comes (%s): the focus is on the block @PART-290", async empty => {
        const {user} = await show(<Queue start={["علي حسن"]} empty={empty}/>);
        await enter(user, "علي حسن");
        const block = await screen.findByTestId("empty");
        await waitFor(() => expect(block).toContainElement(document.activeElement as HTMLElement));
    });

    test("the only line goes and nothing comes in its place: the focus is on the heading above @PART-290", async () => {
        const {user} = await show(<Queue start={["علي حسن"]} empty="nothing"/>);
        await enter(user, "علي حسن");
        await waitFor(() => expect(screen.queryByRole("list")).not.toBeInTheDocument());
        await waitFor(() => expect(screen.getByRole("heading", {name: LABEL})).toHaveFocus());
    });

    test.each(["the line", "its button"])("others come, go and change places above: the focus is still on the same person's (%s), and Enter acts on that one @PART-291", async where => {
        const onPress = vi.fn<(name: string) => Outcome>(() => "opened");
        const people = (now: string[]) => (
            <List label={LABEL}>{now.map(name => (
                <Line key={name} id={name} name={name} open={{onPress: () => onPress(name)}} act={{label: ENTER, name: `${ENTER} ${name}`, onPress: () => onPress(`${ENTER} ${name}`)}}/>
            ))}</List>
        );
        const sara = where === "the line" ? "سارة محمود" : `${ENTER} سارة محمود`;
        const {user, again} = await show(people(PEOPLE));
        await user.tab();
        await user.keyboard("{ArrowDown}{ArrowDown}");
        if (where !== "the line") await user.tab();
        expect(button(sara)).toHaveFocus();

        for (const [what, now] of [
            ["someone comes above", ["دينا رضا", ...PEOPLE]], ["one above goes", ["دينا رضا", "منى سعيد", "سارة محمود", "كريم عادل"]],
            ["they change places", ["كريم عادل", "سارة محمود", "منى سعيد", "دينا رضا"]], ["she is the first", ["سارة محمود", "دينا رضا", "كريم عادل"]],
        ] as const) {
            again(people([...now]));
            await waitFor(() => expect(button(sara), what).toHaveFocus());
            onPress.mockClear();
            nextPress();
            await user.keyboard("{Enter}");
            expect(onPress.mock.calls, what).toEqual([[sara]]);
        }
        await user.keyboard("{ArrowDown}");
        expect(focusedLine(), "down goes to the one after her now").toBe("دينا رضا");
    });
});

describe("The line whose panel is open @area:ux", () => {
    test("a reader hears that it is the current one, one line at a time; closed, none is @PART-292", async () => {
        const people = (open?: string) => <List label={LABEL}>{PEOPLE.map(name => <Line key={name} id={name} name={name} open={{onPress: () => "opened"}} isOpen={name === open}/>)}</List>;
        const isCurrent = (element: Element) => !["", "false", null].includes(element.getAttribute("aria-current"));
        const current = () => PEOPLE.filter(name => [lineOf(name), ...lineOf(name).querySelectorAll("*")].some(isCurrent));
        const {again} = await show(people());
        expect(current()).toEqual([]);
        again(people("منى سعيد"));
        expect(current()).toEqual(["منى سعيد"]);
        again(people("كريم عادل"));
        expect(current()).toEqual(["كريم عادل"]);
        again(people());
        expect(current()).toEqual([]);
    });
});

describe("What stands in a list's place @area:ux", () => {
    type State = "lines" | "none" | "loading" | "failed" | "again";
    const onEnter = vi.fn();
    const Patients = ({state}: { state: State }) => (
        <section>
            <h2>{LABEL}</h2>
            {state === "loading" ? <Loading><Placeholder shape="row" count={5}/></Loading>
                : state === "failed" ? <ErrorBlock onTryAgain={() => "notDone"}/>
                : state === "none" ? <EmptyBlock kind="allDone" text="لا أحد ينتظر."/>
                : <List label={LABEL} busy={state === "again"}>{PEOPLE.map(name => (
                    <Line key={name} id={name} name={name} act={{label: ENTER, name: `${ENTER} ${name}`, onPress: () => onEnter(name)}}/>
                ))}</List>}
        </section>
    );
    const shown = () => ({
        lines: screen.queryAllByRole("listitem").length, empty: screen.queryByText("لا أحد ينتظر.") !== null, failed: screen.queryByText("لم نستطع عرض هذا الجزء.") !== null,
        tryAgain: screen.queryByRole("button", {name: "حاول مرة أخرى"}) !== null,
    });
    const NOTHING = {lines: 0, empty: false, failed: false, tryAgain: false};

    test.each([
        ["lines", {...NOTHING, lines: 4}], ["none", {...NOTHING, empty: true}], ["failed", {...NOTHING, failed: true, tryAgain: true}], ["again", {...NOTHING, lines: 4}],
    ] as const)("%s: that alone, and never two of them @PART-295", async (state, expected) => {
        await show(<Patients state={state}/>);
        expect(shown()).toEqual(expected);
    });

    test("still loading: placeholders that aren't read, then the word for it; no line, not empty, not failed @PART-295", async () => {
        const clock = stopClock();
        const {container} = await show(<Patients state="loading"/>);
        await clock.pass(300);
        expect(container.querySelectorAll("[aria-hidden=true]").length).toBeGreaterThan(0);
        expect(shown()).toEqual(NOTHING);
        await clock.pass(1_700);
        expect(screen.getAllByText("جارٍ التحميل").length).toBeGreaterThan(0);
        expect(shown()).toEqual(NOTHING);
    });

    test("loading again: the same lines stay, marked as busy, with the focus where it was, and their acts work @PART-295", async () => {
        onEnter.mockClear();
        const {user, again} = await show(<Patients state="lines"/>);
        const before = lines();
        expect(list()).not.toHaveAttribute("aria-busy", "true");
        act(() => button(`${ENTER} منى سعيد`).focus());
        again(<Patients state="again"/>);
        expect(list()).toHaveAttribute("aria-busy", "true");
        expect(lines()).toEqual(before);
        expect(button(`${ENTER} منى سعيد`)).toHaveFocus();
        await user.keyboard("{Enter}");
        expect(onEnter.mock.calls).toEqual([["منى سعيد"]]);
        await user.keyboard("{ArrowDown}");
        expect(focusedLine()).toBe("سارة محمود");
    });
});

describe("A long list @area:ux", () => {
    const STEP = 50;
    const Long = ({total, onAsk = nothing, onOpen = nothing, answer}: { total: number; onAsk?: () => void; onOpen?: (index: number) => void; answer?: Promise<Outcome> }) => {
        const [shown, setShown] = useState(Math.min(STEP, total));
        const add = () => setShown(now => Math.min(now + STEP, total));
        const onMore = () => {
            onAsk();
            return answer ? answer.then(add) : add();
        };
        return (
            <>
                <List label={LABEL} more={shown < total ? {shown, total, onMore} : undefined}>
                    {Array.from({length: shown}, (_, index) => <Line key={index} id={index} name={`مريض رقم ${index + 1}`} open={{onPress: () => {
                        onOpen(index + 1);
                        return "opened";
                    }}}/>)}
                </List>
                <Button onPress={nothing}>بعد</Button>
            </>
        );
    };
    const more = () => screen.queryByRole("button", {name: /^اعرض/});
    const says = (words: string) => screen.queryAllByText((_text, element) => plain(element?.textContent) === words).length > 0;
    const nameIn = (line: Element) => plain(line.textContent);

    test("the first 50, the button that adds 50 and the total; then the others under them, the focus on the first new one; at the last the button is gone @PART-301", async () => {
        const {user} = await show(<Long total={120}/>);
        expect(lines()).toHaveLength(50);
        expect(plain(more()?.textContent)).toBe("اعرض 50 أخرى");
        expect(says("50 من 120")).toBe(true);

        const first = lines();
        await press(user, more()!);
        await waitFor(() => expect(lines()).toHaveLength(100));
        expect(lines().slice(0, 50), "those that were there are the same ones in their places").toEqual(first);
        await waitFor(() => expect(nameIn(document.activeElement!.closest("li")!)).toBe("مريض رقم 51"));
        expect(says("100 من 120")).toBe(true);
        expect(plain(more()?.textContent), "what is left").toBe("اعرض 20 أخرى");

        await press(user, more()!);
        await waitFor(() => expect(lines()).toHaveLength(120));
        await waitFor(() => expect(nameIn(document.activeElement!.closest("li")!)).toBe("مريض رقم 101"));
        expect(more()).not.toBeInTheDocument();
    });

    test("lines that come with an answer: pressed twice it asks once, and the focus is on the first new one @PART-301", async () => {
        const answer = anAnswer();
        const onAsk = vi.fn();
        const {user} = await show(<Long total={150} onAsk={onAsk} answer={answer.promise}/>);
        const button = more()!;
        act(() => button.focus());
        await user.keyboard("{Enter}");
        nextPress();
        await user.keyboard("{Enter}");
        expect(onAsk).toHaveBeenCalledTimes(1);
        expect(lines()).toHaveLength(50);
        await answer.come();
        await waitFor(() => expect(lines()).toHaveLength(100));
        await waitFor(() => expect(nameIn(document.activeElement!.closest("li")!)).toBe("مريض رقم 51"));
        expect(more()).toBeInTheDocument();
    });

    test.each(["Enter", "Space"])("pressed twice quickly by %s: 50 more come once, and the first new line, which has the focus, isn't opened; a later press opens it @PART-301", async key => {
        const clock = stopClock();
        const onOpen = vi.fn();
        const {user} = await show(<Long total={170} onOpen={onOpen}/>);
        act(() => more()!.focus());
        await user.keyboard(`[${key}]`);
        expect(lines()).toHaveLength(100);
        expect(nameIn(document.activeElement!.closest("li")!)).toBe("مريض رقم 51");
        await clock.pass(300);
        await user.keyboard(`[${key}]`);
        expect(onOpen).not.toHaveBeenCalled();
        expect(lines()).toHaveLength(100);
        await clock.pass(300);
        await user.keyboard(`[${key}]`);
        expect(onOpen.mock.calls).toEqual([[51]]);
    });

    test("pressed twice quickly by the mouse, 50 more come once @PART-301", async () => {
        // However long this machine takes to draw the lines between the two
        stopClock();
        const {user} = await show(<Long total={170}/>);
        await user.dblClick(more()!);
        await waitFor(() => expect(lines()).toHaveLength(100));
        await act(async () => undefined);
        expect(lines()).toHaveLength(100);
    });

    test("whoever went on to something else while the next lines come stays there @PART-302", async () => {
        const answer = anAnswer();
        const {user} = await show(<Long total={150} answer={answer.promise}/>);
        act(() => more()!.focus());
        await user.keyboard("{Enter}");
        act(() => button("بعد").focus());
        await answer.come();
        await waitFor(() => expect(lines()).toHaveLength(100));
        expect(button("بعد")).toHaveFocus();
    });

    test("the next lines don't come: those that are there and the focus stay; what the page adds later by itself doesn't move it, and the next press does @PART-301", async () => {
        const [failed, came] = [anAnswer(), anAnswer()];
        const answers = [failed, came];
        const onMore = vi.fn(() => answers[onMore.mock.calls.length - 1].promise);
        const page = (shown: number) => <List label={LABEL} more={{shown, total: 170, onMore}}>
            {Array.from({length: shown}, (_, index) => <Line key={index} id={index} name={`مريض رقم ${index + 1}`} open={{onPress: () => "opened"}}/>)}
        </List>;
        const {user, again} = await show(page(50));
        act(() => more()!.focus());
        await user.keyboard("{Enter}");
        // The page may draw itself anew while it waits
        again(page(50));
        await failed.come("notDone");
        await waitFor(() => expect(more()).not.toHaveAttribute("aria-busy", "true"));
        expect(lines()).toHaveLength(50);
        expect(more()).toHaveFocus();
        again(page(51));
        expect(more(), "nobody asked for this one").toHaveFocus();

        nextPress();
        await user.keyboard("{Enter}");
        expect(onMore).toHaveBeenCalledTimes(2);
        again(page(101));
        await came.come();
        expect(nameIn(document.activeElement!.closest("li")!)).toBe("مريض رقم 52");
    });

    test("50 or fewer: all of them, and no button @PART-301", async () => {
        await show(<Long total={50}/>);
        expect(lines()).toHaveLength(50);
        expect(more()).not.toBeInTheDocument();
    });
});
