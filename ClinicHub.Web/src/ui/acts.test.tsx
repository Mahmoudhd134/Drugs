import {act, screen, waitFor} from "@testing-library/react";
import type {UserEvent} from "@testing-library/user-event";
import {Users} from "lucide-react";
import type {ReactNode} from "react";
import {describe, expect, test, vi} from "vitest";
import {Button} from "./button/Button.tsx";
import {IconButton} from "./button/IconButton.tsx";
import {PressGuard} from "./button/PressGuard.tsx";
import {DoctorCall} from "./call/DoctorCall.tsx";
import {SwitchField} from "./field/SwitchField.tsx";
import {Frame} from "./frame/Frame.tsx";
import {MainButton} from "./frame/MainButton.tsx";
import {PageTop} from "./frame/PageTop.tsx";
import {Menu} from "./menu/Menu.tsx";
import {ResultMessage} from "./result/ResultMessage.tsx";
import {Strip} from "./strip/Strip.tsx";
import {Strips} from "./strip/Strips.tsx";
import {anAnswer, holdKey, leaveWithMouse, listen, plain, show, stopClock} from "../test/testUi.tsx";
import type {Outcome, Press} from "./types.ts";
import {Window} from "./window/Window.tsx";

/** What an act of any part answers, and what records something (docs/design/ui-parts.md, "For all parts"). */

const nothing = () => undefined;
const button = (name = "سجّل") => screen.getByRole("button", {name});
const press = (user: UserEvent) => user.click(button());
const choose = async (user: UserEvent) => {
    // After an act the menu closes, and is still there while it leaves; it stays open when the act can't be recorded
    const opener = screen.getByRole("button", {name: "خيارات أكثر", hidden: true});
    if (opener.getAttribute("aria-expanded") !== "true") {
        await waitFor(() => expect(screen.queryByRole("menu")).not.toBeInTheDocument());
        await user.click(opener);
    }
    await screen.findByRole("menu");
    await user.click(screen.getByRole("menuitem", {name: /^سجّل/}));
    // From the item to the menu's button, for the next time
    leaveWithMouse();
};
type Acting = { onPress: Press; records?: boolean; name?: string };
const PARTS: [part: string, drawn: (act: Acting) => ReactNode, press: (user: UserEvent) => Promise<void>][] = [
    ["a button", act => <Button {...act}>سجّل</Button>, press],
    ["a main button", act => <MainButton {...act}>سجّل</MainButton>, press],
    ["a menu item", act => <Menu items={[{id: "1", label: "سجّل", ...act}]}/>, choose],
    ["a window", act => <Window open onClose={nothing} title="تسجيل الدفع" act={{label: "سجّل", ...act}}>300 ج</Window>, press],
    ["a strip", act => <Strip act={{label: "سجّل", ...act}}>حجز لم يكتمل: علي</Strip>, press],
    ["a result", act => <ResultMessage result={{id: 1, kind: "done", text: "وصل علي حسن.", next: [{label: "سجّل", ...act}]}} onClose={nothing}/>, press],
    ["a call", act => <DoctorCall call={{id: 1, number: 5, name: "علي حسن", doctor: "د. هدى"}} act={{label: "سجّل", ...act}} onNoReply={nothing}/>, press],
];

describe("What an act answers @area:ux", () => {
    test.each(PARTS)("%s, in a guard: not done, and the page told the person: it acts again at once @PART-186", async (_part, drawn, press) => {
        const onPress = vi.fn(async (): Promise<Outcome> => "notDone");
        const {user} = await show(<PressGuard>{drawn({onPress})}</PressGuard>);
        await press(user);
        await press(user);
        expect(onPress).toHaveBeenCalledTimes(2);
    });

    const OUTCOMES = [["not done", "notDone", 2], ["nobody knows", "unknown", 1], ["done", undefined, 1], ["it only opened something", "opened", 2]] as const;
    test.each(OUTCOMES.flatMap(([what, outcome, soon]) => (["at once", "later"] as const).map(when => ({what, outcome, soon, when}))))("in a guard, $what, said $when: Enter right after it, and a second later @PART-186", async ({outcome, soon, when}) => {
        const onPress = vi.fn((): Outcome | Promise<Outcome> => when === "later" ? Promise.resolve(outcome) : outcome);
        const clock = stopClock();
        const {user} = await show(<PressGuard><Button onPress={onPress}>سجّل</Button></PressGuard>);
        await user.tab();
        expect(button()).toHaveFocus();
        await user.keyboard("{Enter}");
        expect(onPress).toHaveBeenCalledTimes(1);
        await clock.pass(900);
        await user.keyboard("{Enter}");
        expect(onPress).toHaveBeenCalledTimes(soon);
        await clock.pass(1_000);
        await user.keyboard("{Enter}");
        expect(onPress).toHaveBeenCalledTimes(soon + 1);
    });

    test.each(PARTS)("%s: an error nobody expected is reported once, and counts as not done @PART-187", async (_part, drawn, press) => {
        const reported = vi.fn();
        vi.stubGlobal("reportError", reported);
        const answer = anAnswer();
        const onPress = vi.fn<Press>().mockReturnValueOnce(answer.promise).mockReturnValue(undefined);
        const {user} = await show(drawn({onPress}));
        await press(user);
        expect(reported).not.toHaveBeenCalled();
        await answer.fail();
        await waitFor(() => expect(reported.mock.calls).toEqual([[new Error("no answer")]]));
        await press(user);
        expect(onPress).toHaveBeenCalledTimes(2);
        expect(reported).toHaveBeenCalledTimes(1);
    });

    test("an act that throws at once is reported too @PART-187", async () => {
        const reported = vi.fn();
        vi.stubGlobal("reportError", reported);
        const {user} = await show(<Button onPress={() => { throw new Error("broken"); }}>سجّل</Button>);
        await user.click(button());
        expect(reported.mock.calls).toEqual([[new Error("broken")]]);
    });
});

const NOT_RECORDED = {ar: "لم يُسجَّل: لا يوجد إنترنت، ولن يُرسل وحده. اضغط مرة أخرى عندما يعود.", en: "Not recorded: there is no internet, and it won't be sent by itself. Press again when it is back."};
const inFrame = (page: ReactNode, offline: boolean) => (
    <Frame clinic={{name: "عيادة النور", letter: "ن"}} destinations={[{id: "1", label: "المرضى", icon: Users, href: "/1"}]} onNavigate={nothing} person="سارة" onLock={nothing} onReport={nothing}
           offline={offline ? "لا يوجد إنترنت." : undefined}>
        <PageTop title="المرضى"/>
        {page}
    </Frame>
);

describe("An act that only opened something @area:ux", () => {
    type When = "at once" | "later";
    const answers = (outcome: Outcome, when: When): Press => () => when === "later" ? Promise.resolve(outcome) : outcome;
    const enter = () => button("أدخل علي حسن");
    /** A line with two ways to open something, and its own act. */
    const drawLine = (open: Press, onEnter: Press, inMenu?: { opensWindow?: boolean }) => (
        <PressGuard>
            <ul>
                <li data-line="">
                    {inMenu
                        ? <Menu of="علي حسن" items={[{id: "details", label: "تفاصيل", onPress: open, ...inMenu}]}/>
                        : <Button name="تفاصيل علي حسن" onPress={open}>تفاصيل</Button>}
                    <Button name="أدخل علي حسن" onPress={onEnter}>أدخل</Button>
                </li>
            </ul>
        </PressGuard>
    );
    const WHENS = ["at once", "later"] as const;
    // Every element is at the same place here: a guarded place would be every place
    const WAYS: [way: string, enterBy: (user: UserEvent) => Promise<void>][] = [
        ["the mouse", user => user.click(enter())],
        ["a finger", user => user.pointer({keys: "[TouchA]", target: enter()})],
        ["Enter", async user => {
            act(() => enter().focus());
            await user.keyboard("{Enter}");
        }],
        ["Space", async user => {
            act(() => enter().focus());
            await user.keyboard(" ");
        }],
    ];

    test.each(WHENS.flatMap(when => WAYS.flatMap(([way, enterBy]) => [0, 1_000].map(wait => ({when, way, enterBy, wait})))))(
        "said $when: the line's other button acts $wait ms later by $way, and nothing is said @PART-246", async ({when, enterBy, wait}) => {
            const clock = stopClock();
            const onEnter = vi.fn();
            const {user} = await show(drawLine(answers("opened", when), onEnter));
            const heard = listen();
            await user.click(button("تفاصيل علي حسن"));
            await clock.pass(wait);
            await enterBy(user);
            expect(onEnter).toHaveBeenCalledTimes(1);
            expect(heard).toEqual([]);
        });

    test.each(WHENS.flatMap(when => ([["done", undefined], ["nobody knows", "unknown"]] as const).map(([what, outcome]) => ({when, what, outcome}))))(
        "$what, said $when: the line's other button does nothing for 3 seconds by mouse @PART-246", async ({when, outcome}) => {
            const clock = stopClock();
            const onEnter = vi.fn();
            const {user} = await show(drawLine(answers(outcome, when), onEnter));
            await user.click(button("تفاصيل علي حسن"));
            for (const wait of [1_000, 1_900]) {
                await clock.pass(wait);
                await user.click(enter());
                expect(onEnter).not.toHaveBeenCalled();
            }
            await clock.pass(100);
            await user.click(enter());
            expect(onEnter).toHaveBeenCalledTimes(1);
        });

    test.each(PARTS)("%s, in a guard: it only opened something: it acts again at once @PART-246", async (_part, drawn, press) => {
        const onPress = vi.fn(async (): Promise<Outcome> => "opened");
        const {user} = await show(<PressGuard>{drawn({onPress})}</PressGuard>);
        await press(user);
        await press(user);
        expect(onPress).toHaveBeenCalledTimes(2);
    });

    // One is for the phone and one for the computer: the sheet that hides the other isn't here
    test.each([0, 1])("the button of the strips that are hidden (%d) only opens them: what stands beside it acts at once @PART-248", async index => {
        const clock = stopClock();
        const [onEnter, onOpenRest] = [vi.fn(), vi.fn()];
        const {user} = await show(
            <PressGuard>
                <div data-line="">
                    <Strips items={[{id: "1", text: "حجز لم يكتمل: علي"}, {id: "2", text: "حجز لم يكتمل: منى"}]} most={1} rest={count => `${count} آخر`} onOpenRest={onOpenRest}/>
                    <Button name="أدخل علي حسن" onPress={onEnter}>أدخل</Button>
                </div>
            </PressGuard>,
        );
        await user.click(screen.getAllByRole("button", {name: "1 آخر"})[index]);
        await clock.pass(0);
        await user.click(enter());
        expect(onOpenRest).toHaveBeenCalledTimes(1);
        expect(onEnter).toHaveBeenCalledTimes(1);
    });

    const chooseDetails = async (user: UserEvent, byMouse: boolean) => {
        const opener = screen.getByRole("button", {name: (name: string) => plain(name) === "خيارات أكثر: علي حسن"});
        act(() => opener.focus());
        await (byMouse ? user.click(opener) : user.keyboard("{Enter}"));
        const details = await screen.findByRole("menuitem", {name: /^تفاصيل/});
        await waitFor(() => expect(details).toHaveFocus());
        await (byMouse ? user.click(details) : user.keyboard("{Enter}"));
    };
    const OPENS = [
        ["an item with `opensWindow` that answers nothing", undefined, true],
        ["an item that answers `opened`", "opened", false],
    ] as const;
    test.each(OPENS.flatMap(([what, outcome, opensWindow]) => WHENS.map(when => ({what, outcome, opensWindow, when}))))(
        "$what, $when: Enter acts on the line at once, the mouse after the half second of a double press @PART-247", async ({outcome, opensWindow, when}) => {
            const clock = stopClock();
            const onEnter = vi.fn();
            const {user} = await show(drawLine(answers(outcome, when), onEnter, {opensWindow}));
            await chooseDetails(user, false);
            act(() => enter().focus());
            await user.keyboard("{Enter}");
            expect(onEnter, "by Enter").toHaveBeenCalledTimes(1);
            // What Enter did there is over
            await clock.pass(3_000);
            await chooseDetails(user, true);
            await clock.pass(400);
            await user.click(enter());
            expect(onEnter, "a double press").toHaveBeenCalledTimes(1);
            await clock.pass(200);
            await user.click(enter());
            expect(onEnter, "by mouse").toHaveBeenCalledTimes(2);
        });

    test.each([
        ["an item with `opensWindow` that answers `unknown`", "unknown", true], ["an item that answers nothing", undefined, false],
    ] as const)("%s: the line is guarded @PART-247", async (_what, outcome, opensWindow) => {
        const clock = stopClock();
        const onEnter = vi.fn();
        const {user} = await show(drawLine(answers(outcome, "at once"), onEnter, {opensWindow}));
        await chooseDetails(user, false);
        await clock.pass(900);
        act(() => enter().focus());
        await user.keyboard("{Enter}");
        await user.click(enter());
        expect(onEnter).not.toHaveBeenCalled();
    });
});

describe("A key held down on an act @area:ux", () => {
    // The menu's own cases are in Menu.test.tsx
    const HELD: [part: string, drawn: (act: Acting) => ReactNode][] = [
        ...PARTS.filter(([part]) => part !== "a menu item").map(([part, drawn]): [string, (act: Acting) => ReactNode] => [part, drawn]),
        ["an icon button", ({onPress}) => <IconButton icon={Users} name="سجّل" onPress={onPress}/>],
        ["the leaving button beside a main button", ({onPress}) => <MainButton onPress={nothing} leave={{label: "سجّل", onPress}}>احفظ</MainButton>],
    ];
    const ENDS: [when: string, answer: Press][] = [["done at once", nothing], ["done after an answer", async () => undefined]];

    test.each(HELD.flatMap(([part, drawn]) => ENDS.flatMap(([when, answer]) => (["Enter", "Space"] as const).map(key => ({part, drawn, when, answer, key})))))(
        "$part, $when, that stays there: $key held is one press; released and pressed again it is another @PART-244", async ({drawn, answer, key}) => {
            const onPress = vi.fn(answer);
            const {user} = await show(drawn({onPress}));
            act(() => button().focus());
            await holdKey(user, key);
            expect(onPress).toHaveBeenCalledTimes(1);
            expect(button()).toHaveFocus();
            await user.keyboard(`[${key}]`);
            expect(onPress).toHaveBeenCalledTimes(2);
        });
});

describe("What an act is called @area:ux", () => {
    test.each(PARTS.filter(([part]) => part !== "a menu item"))("%s: its name says whose it is, and holds the words that are seen @PART-206", async (_part, drawn) => {
        await show(drawn({onPress: nothing, name: "سجّل حضور علي حسن"}));
        expect(plain(button("سجّل حضور علي حسن").textContent)).toBe("سجّل");
        expect(screen.queryByRole("button", {name: "سجّل"})).not.toBeInTheDocument();
    });
});

describe("What records something, with no internet @area:ux", () => {
    test.each(PARTS)("%s: looks disabled, takes the press, doesn't act and says why; with the internet back it acts @PART-189", async (part, drawn, press) => {
        const onPress = vi.fn();
        const {user, again} = await show(inFrame(drawn({onPress, records: true}), true));
        const heard = listen();
        await press(user);
        await press(user);
        expect(onPress).not.toHaveBeenCalled();
        expect(screen.getAllByText(NOT_RECORDED.ar).length).toBeGreaterThan(0);
        const pressed = part === "a menu item" ? screen.getByRole("menuitem", {name: /^سجّل/}) : button();
        expect(pressed).toHaveAttribute("aria-disabled", "true");
        await waitFor(() => expect(heard.filter(text => text.includes(NOT_RECORDED.ar)), "read out at each press").toHaveLength(2));
        again(inFrame(drawn({onPress, records: true}), false));
        await waitFor(() => expect(screen.queryByText(NOT_RECORDED.ar)).not.toBeInTheDocument());
        await press(user);
        expect(onPress).toHaveBeenCalledTimes(1);
    });

    test.each(["ar", "en"] as const)("%s: the button's reason stands beside it after the first press, tied to it @PART-189", async lang => {
        const {user} = await show(inFrame(<Button records onPress={nothing}>سجّل</Button>, true), {lang});
        expect(screen.queryByText(NOT_RECORDED[lang])).not.toBeInTheDocument();
        await user.tab();
        button().focus();
        await user.keyboard("{Enter}");
        const reasons = (button().getAttribute("aria-describedby") ?? "").split(" ").map(id => plain(document.getElementById(id)?.textContent));
        expect(reasons).toContain(NOT_RECORDED[lang]);
    });

    const drawSwitch = (onChange: () => void, records?: boolean) =>
        <SwitchField label="الحجز من البيت" words={{on: "مفتوح", off: "مقفول"}} on={false} records={records} onChange={onChange}/>;
    const theSwitch = () => screen.getByRole("switch", {name: "الحجز من البيت"});

    test.each([
        ["the mouse", (user: UserEvent) => user.click(theSwitch())],
        ["its words", (user: UserEvent) => user.click(screen.getByText("الحجز من البيت"))],
        ["Space", async (user: UserEvent) => {
            theSwitch().focus();
            await user.keyboard(" ");
        }],
    ])("a switch, by %s: looks disabled, takes the press, doesn't turn and says why, tied to it; with the internet back it turns @PART-236", async (_way, press) => {
        const onChange = vi.fn();
        const {user, again} = await show(inFrame(drawSwitch(onChange, true), true));
        const heard = listen();
        expect(theSwitch()).toHaveAttribute("aria-disabled", "true");
        expect(screen.queryByText(NOT_RECORDED.ar)).not.toBeInTheDocument();
        await press(user);
        await press(user);
        expect(onChange).not.toHaveBeenCalled();
        expect(theSwitch()).toHaveAttribute("aria-checked", "false");
        expect(theSwitch()).toHaveAccessibleDescription(NOT_RECORDED.ar);
        await waitFor(() => expect(heard.filter(text => text.includes(NOT_RECORDED.ar)), "read out at each press").toHaveLength(2));
        again(inFrame(drawSwitch(onChange, true), false));
        await waitFor(() => expect(screen.queryByText(NOT_RECORDED.ar)).not.toBeInTheDocument());
        expect(theSwitch()).not.toHaveAttribute("aria-disabled", "true");
        await press(user);
        expect(onChange.mock.calls).toEqual([[true]]);
    });

    test("a switch that records nothing works on @PART-236", async () => {
        const onChange = vi.fn();
        const {user} = await show(inFrame(drawSwitch(onChange), true));
        await user.click(theSwitch());
        expect(onChange.mock.calls).toEqual([[true]]);
        expect(screen.queryByText(NOT_RECORDED.ar)).not.toBeInTheDocument();
    });

    test.each(PARTS)("%s that only opens or reads works on @PART-189", async (_part, drawn, press) => {
        const onPress = vi.fn();
        const {user} = await show(inFrame(drawn({onPress}), true));
        await press(user);
        expect(onPress).toHaveBeenCalledTimes(1);
        expect(screen.queryByText(NOT_RECORDED.ar)).not.toBeInTheDocument();
    });
});
