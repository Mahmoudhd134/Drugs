import {act, fireEvent, screen, waitFor, within} from "@testing-library/react";
import type {UserEvent} from "@testing-library/user-event";
import {type ReactNode, useState} from "react";
import {describe, expect, test, vi} from "vitest";
import {Ban, Pencil} from "lucide-react";
import {Button} from "../button/Button.tsx";
import {PressGuard} from "../button/PressGuard.tsx";
import {Panel} from "../panel/Panel.tsx";
import {anAnswer, expectIcon, expectInOrder, holdKey, plain, said, show, stopClock, leaveWithMouse} from "../../test/testUi.tsx";
import {Menu} from "./Menu.tsx";
import type {MenuItem} from "./types.ts";

const theButton = () => screen.getByRole("button", {name: "خيارات أكثر"});
const item = (name: string) => screen.getByRole("menuitem", {name});
const expectClosed = () => waitFor(() => expect(screen.queryByRole("menu")).not.toBeInTheDocument());

const showMenu = async () => {
    const pressed = vi.fn();
    const items: MenuItem[] = ["غيّر الموعد", "اطبع", "أضف ملاحظة"].map(label => ({id: label, label, onPress: () => pressed(label)}));
    const after = vi.fn();
    const shown = await show(<><p>قائمة اليوم</p><Menu items={items}/><Button onPress={after}>حجز جديد</Button></>);
    return {...shown, pressed, after};
};

describe("Menu @area:ux", () => {
    test.each([["Enter", "{Enter}"], ["Space", " "], ["ArrowDown", "{ArrowDown}"], ["the mouse", null]] as const)("opened by %s: the focus is on its first item @PART-082", async (_how, key) => {
        const {user, pressed} = await showMenu();
        if (key) {
            await user.tab();
            expect(theButton()).toHaveFocus();
            await user.keyboard(key);
        } else await user.click(theButton());
        await screen.findByRole("menu");
        await waitFor(() => expect(item("غيّر الموعد")).toHaveFocus());
        expect(pressed).not.toHaveBeenCalled();
    });

    test("arrows go round at both ends, Home and End work, and an item acts once and closes it @PART-082", async () => {
        const {user, pressed} = await showMenu();
        await user.tab();
        await user.keyboard("{Enter}");
        await waitFor(() => expect(item("غيّر الموعد")).toHaveFocus());
        for (const [key, name] of [
            ["{ArrowDown}", "اطبع"], ["{ArrowUp}", "غيّر الموعد"], ["{ArrowUp}", "أضف ملاحظة"], ["{ArrowDown}", "غيّر الموعد"], ["{End}", "أضف ملاحظة"], ["{Home}", "غيّر الموعد"],
        ]) {
            await user.keyboard(key);
            await waitFor(() => expect(item(name)).toHaveFocus());
        }
        await user.keyboard("{ArrowDown}{Enter}");
        await expectClosed();
        expect(pressed.mock.calls).toEqual([["اطبع"]]);
    });

    test("Esc closes it and gives the focus to its button @PART-083", async () => {
        const {user, pressed} = await showMenu();
        await user.tab();
        await user.keyboard("{Enter}");
        await waitFor(() => expect(item("غيّر الموعد")).toHaveFocus());
        await user.keyboard("{Escape}");
        await expectClosed();
        await waitFor(() => expect(theButton()).toHaveFocus());
        expect(pressed).not.toHaveBeenCalled();
    });

    test("Tab closes it and goes on @PART-083", async () => {
        const {user, pressed} = await showMenu();
        await user.tab();
        await user.keyboard("{Enter}");
        await waitFor(() => expect(item("غيّر الموعد")).toHaveFocus());
        await user.tab();
        await expectClosed();
        await waitFor(() => expect(screen.getByRole("button", {name: "حجز جديد"})).toHaveFocus());
        expect(pressed).not.toHaveBeenCalled();
    });

    test("a press outside closes it and does no item @PART-083", async () => {
        const {user, pressed, after} = await showMenu();
        await user.click(theButton());
        await screen.findByRole("menu");
        await user.click(screen.getByText("قائمة اليوم"));
        await expectClosed();
        expect(pressed).not.toHaveBeenCalled();
        expect(after).not.toHaveBeenCalled();
    });

    test("its button says that it opens a menu, and whether it is open @PART-084", async () => {
        const {user} = await showMenu();
        expect(theButton()).toHaveAttribute("aria-haspopup", "menu");
        expect(theButton()).toHaveAttribute("aria-expanded", "false");
        const button = theButton();
        await user.click(button);
        await screen.findByRole("menu");
        expect(button).toHaveAttribute("aria-expanded", "true");
        await user.keyboard("{Escape}");
        await waitFor(() => expect(button).toHaveAttribute("aria-expanded", "false"));
    });

    test.each([0, 1, 2])("the dangerous item given at place %d is last, after a separator, and what opens a window ends in «…» @PART-085", async place => {
        const items: MenuItem[] = [
            {id: "edit", label: "غيّر الموعد", icon: Pencil, opensWindow: true, onPress: vi.fn()},
            {id: "print", label: "اطبع", onPress: vi.fn()},
        ];
        items.splice(place, 0, {id: "cancel", label: "ألغِ الحجز", icon: Ban, danger: true, opensWindow: true, onPress: vi.fn()});
        const {user} = await show(<Menu items={items}/>);
        await user.click(theButton());
        const menu = await screen.findByRole("menu");
        const drawn = within(menu).getAllByRole("menuitem");
        expect(drawn.map(element => plain(element.textContent))).toEqual(["غيّر الموعد…", "اطبع", "ألغِ الحجز…"]);
        expectIcon(drawn[2]);
        expect(within(menu).getAllByRole("separator")).toHaveLength(1);
        expectInOrder(drawn[1], within(menu).getByRole("separator"), drawn[2]);
    });

    test.each([["ar", "خيارات أكثر: علي حسن"], ["en", "More options: علي حسن"]] as const)("%s: a line's menu is «⋯» alone, and its name says whose it is @PART-086", async (lang, name) => {
        await show(<Menu of="علي حسن" items={[{id: "edit", label: "غيّر الموعد", onPress: vi.fn()}]}/>, {lang});
        const button = screen.getByRole("button", {name: said(name)});
        if (button.querySelector("svg")) expect(plain(button.textContent)).toBe("");
        else expect(plain(button.textContent)).toBe("⋯");
    });

    test("an item whose act still runs can't be started again, and shows that it works @PART-194", async () => {
        const answer = anAnswer();
        const onPress = vi.fn(() => answer.promise);
        const {user} = await show(<Menu items={[{id: "print", label: "اطبع", onPress}, {id: "note", label: "أضف ملاحظة", onPress: vi.fn()}]}/>);
        const choose = async () => {
            await user.click(theButton());
            await screen.findByRole("menu");
            const print = screen.getByRole("menuitem", {name: /^اطبع/});
            const works = print.closest("[aria-busy=true]") !== null || print.querySelector("[aria-busy=true]") !== null;
            await user.click(print);
            leaveWithMouse();
            if (screen.queryByRole("menu")) await user.keyboard("{Escape}");
            await expectClosed();
            return works;
        };

        expect(await choose(), "before").toBe(false);
        expect(await choose(), "while it runs").toBe(true);
        expect(onPress).toHaveBeenCalledTimes(1);
        await answer.come();
        expect(await choose(), "after the answer").toBe(false);
        expect(onPress).toHaveBeenCalledTimes(2);
    });

    test.each([
        ["at once", () => undefined],
        ["after an answer", async () => undefined],
    ])("an item whose act removes the menu %s: the focus goes to what took its place @PART-087", async (_when, answer) => {
        const Line = () => {
            const [cancelled, setCancelled] = useState(false);
            const cancel = () => {
                const answered = answer();
                if (answered) return answered.then(() => setCancelled(true));
                setCancelled(true);
            };
            return (
                <ul>
                    <li><Button onPress={vi.fn()}>أدخل منى</Button></li>
                    <li>{cancelled ? <Button onPress={vi.fn()}>أعد الحجز</Button> : <Menu of="علي حسن" items={[{id: "cancel", label: "ألغِ الحجز", onPress: cancel}]}/>}</li>
                    <li><Button onPress={vi.fn()}>أدخل عادل</Button></li>
                </ul>
            );
        };
        const {user} = await show(<Line/>);
        await user.tab();
        await user.tab();
        expect(screen.getByRole("button", {name: said("خيارات أكثر: علي حسن")})).toHaveFocus();
        await user.keyboard("{Enter}");
        await waitFor(() => expect(item("ألغِ الحجز")).toHaveFocus());
        await user.keyboard("{Enter}");
        await expectClosed();
        await waitFor(() => expect(screen.getByRole("button", {name: "أعد الحجز"})).toHaveFocus());
    });
});

describe("A menu's act and the press after it @area:ux", () => {
    const nothing = () => undefined;
    const button = (name: string) => screen.getByRole("button", {name: said(name)});
    const menuOf = (name: string) => button(`خيارات أكثر: ${name}`);
    const enter = async (user: UserEvent, on: HTMLElement) => {
        act(() => on.focus());
        await user.keyboard("{Enter}");
    };
    /** By keyboard, from the menu's button to the item. */
    const choose = async (user: UserEvent, of: string, label: string) => {
        await enter(user, menuOf(of));
        await waitFor(() => expect(item(label)).toHaveFocus());
        await user.keyboard("{Enter}");
    };

    type Answer = () => void | Promise<void>;
    const SLOW = 4_000;
    const WHEN: [when: string, answer: Answer, takes: number][] = [
        ["at once", () => undefined, 0], ["after an answer", async () => undefined, 0], ["after an answer of 4 seconds", () => new Promise(done => setTimeout(done, SLOW)), SLOW],
    ];
    const Waiting = ({answer, onEnter = nothing}: { answer: Answer; onEnter?: (name: string) => void }) => {
        const [names, setNames] = useState(["علي حسن", "منى سعيد", "عادل كامل"]);
        const cancel = (name: string) => {
            const goes = () => setNames(now => now.filter(one => one !== name));
            const answered = answer();
            return answered ? answered.then(goes) : goes();
        };
        return (
            <ul>
                {names.map(name => (
                    <li key={name} data-line="">
                        <Button size="line" name={`أدخل ${name}`} onPress={() => onEnter(name)}>أدخل</Button>
                        <Menu of={name} items={[{id: "cancel", label: "ألغِ الحجز", onPress: () => cancel(name)}]}/>
                    </li>
                ))}
            </ul>
        );
    };
    /** Enter kept down: the browser repeats the key, and each repeat nobody stops presses the focused button. */
    const repeatEnter = () => act(async () => {
        const focused = document.activeElement as HTMLElement;
        if (fireEvent.keyDown(focused, {key: "Enter", code: "Enter", repeat: true})) focused.click();
    });
    const PLACES: [place: string, drawn: (list: ReactNode) => ReactNode][] = [
        ["a list", list => <PressGuard>{list}</PressGuard>],
        ["a list in a panel", list => <Panel open subject="1" onClose={nothing} title="مواعيد اليوم"><PressGuard>{list}</PressGuard></Panel>],
    ];

    test.each(PLACES.flatMap(([place, drawn]) => WHEN.flatMap(([when, answer, takes]) => ([["Enter", "{Enter}"], ["Space", " "]] as const).map(([name, key]) => ({place, drawn, when, answer, takes, name, key})))))(
        "$place, the line goes $when: $name 0.9 seconds later doesn't press the next line's button; at 1 second it does @PART-230", async ({drawn, answer, takes, key}) => {
            const clock = stopClock();
            const onEnter = vi.fn();
            const {user} = await show(drawn(<Waiting answer={answer} onEnter={onEnter}/>));
            await choose(user, "علي حسن", "ألغِ الحجز");
            await clock.pass(takes);
            await clock.pass(900);
            expect(screen.queryByRole("button", {name: "أدخل علي حسن"})).not.toBeInTheDocument();
            expect(button("أدخل منى سعيد")).toHaveFocus();
            await user.keyboard(key);
            expect(onEnter).not.toHaveBeenCalled();
            await clock.pass(100);
            await user.keyboard(key);
            expect(onEnter.mock.calls).toEqual([["منى سعيد"]]);
        });

    test.each([["since the item", 0], ["since half a second after the act", 500]])("Enter held %s, for 5 seconds: the next line's button isn't pressed until it is released and pressed again @PART-230", async (_since, later) => {
        const clock = stopClock();
        const onEnter = vi.fn();
        const {user} = await show(<PressGuard><Waiting answer={() => undefined} onEnter={onEnter}/></PressGuard>);
        await enter(user, menuOf("علي حسن"));
        await waitFor(() => expect(item("ألغِ الحجز")).toHaveFocus());
        if (later) {
            await user.keyboard("{Enter}");
            await clock.pass(later);
        }
        await user.keyboard("{Enter>}");
        await clock.pass(0);
        expect(button("أدخل منى سعيد")).toHaveFocus();
        for (let i = 0; i < 10; i++) {
            await clock.pass(500);
            await repeatEnter();
        }
        await user.keyboard("{/Enter}");
        expect(onEnter).not.toHaveBeenCalled();
        await user.keyboard("{Enter}");
        expect(onEnter.mock.calls).toEqual([["منى سعيد"]]);
    });

    test("the menu opened again while its act runs, and the answer takes the line away: the focus goes to what took its place @PART-241", async () => {
        const answer = anAnswer();
        const {user} = await show(<Waiting answer={() => answer.promise.then(nothing)}/>);
        await choose(user, "علي حسن", "ألغِ الحجز");
        await expectClosed();
        await user.keyboard("{Enter}");
        const menu = await screen.findByRole("menu");
        await waitFor(() => expect(menu).toContainElement(document.activeElement as HTMLElement));
        await answer.come();
        await waitFor(() => expect(button("أدخل منى سعيد")).toHaveFocus());
        expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    });

    test("in a guard, an item that isn't done: Enter right after it opens the menu again @PART-230", async () => {
        stopClock();
        const {user} = await show(<PressGuard><Menu of="علي حسن" items={[{id: "cancel", label: "ألغِ الحجز", onPress: () => "notDone"}]}/></PressGuard>);
        await choose(user, "علي حسن", "ألغِ الحجز");
        expect(menuOf("علي حسن")).toHaveFocus();
        await user.keyboard("{Enter}");
        await waitFor(() => expect(menuOf("علي حسن")).toHaveAttribute("aria-expanded", "true"));
    });

    test.each(WHEN)("an item that closes its panel %s: Enter 0.9 seconds later doesn't open it again; at 1 second it does @PART-231", async (_when, answer, takes) => {
        const clock = stopClock();
        const onOpen = vi.fn();
        const List = () => {
            const [open, setOpen] = useState(false);
            const close = () => setOpen(false);
            const cancel = () => {
                const answered = answer();
                return answered ? answered.then(close) : close();
            };
            return <>
                <Button onPress={() => {
                    onOpen();
                    setOpen(true);
                }}>علي حسن</Button>
                <Panel open={open} subject="1" onClose={close} title="علي حسن"><Menu of="علي حسن" items={[{id: "cancel", label: "ألغِ الحجز", onPress: cancel}]}/></Panel>
            </>;
        };
        const {user} = await show(<List/>);
        await enter(user, button("علي حسن"));
        await screen.findByRole("complementary", {name: "علي حسن"});
        await choose(user, "علي حسن", "ألغِ الحجز");
        await clock.pass(takes);
        await clock.pass(900);
        expect(screen.queryByRole("complementary")).not.toBeInTheDocument();
        expect(button("علي حسن")).toHaveFocus();
        await user.keyboard("{Enter}");
        expect(onOpen).toHaveBeenCalledTimes(1);
        await clock.pass(100);
        await user.keyboard("{Enter}");
        expect(onOpen).toHaveBeenCalledTimes(2);
    });

    test("an item that goes on to another person in the panel: Enter 0.9 seconds later presses nothing there; at 1 second it does @PART-231", async () => {
        const clock = stopClock();
        const onArrive = vi.fn();
        const Following = () => {
            const [name, setName] = useState("علي حسن");
            return (
                <Panel open subject={name} onClose={nothing} title={name}>
                    <Button onPress={() => onArrive(name)}>سجّل الوصول</Button>
                    <Menu of={name} items={[{id: "next", label: "التالي", onPress: () => setName("منى سعيد")}]}/>
                </Panel>
            );
        };
        const {user} = await show(<Following/>);
        await choose(user, "علي حسن", "التالي");
        await clock.pass(900);
        expect(screen.getByRole("complementary", {name: "منى سعيد"})).toBeInTheDocument();
        await enter(user, button("سجّل الوصول"));
        expect(onArrive).not.toHaveBeenCalled();
        await clock.pass(100);
        await user.keyboard("{Enter}");
        expect(onArrive.mock.calls).toEqual([["منى سعيد"]]);
    });

    test("Space held on the menu's button opens it and presses no item; held on an item it acts once and the menu stays closed @PART-237", async () => {
        const clock = stopClock();
        const onPress = vi.fn();
        const {user} = await show(<Menu of="علي حسن" items={[{id: "print", label: "اطبع", onPress}, {id: "note", label: "أضف ملاحظة", onPress: nothing}]}/>);
        const settle = () => clock.pass(500);
        act(() => menuOf("علي حسن").focus());
        await holdKey(user, "Space", settle);
        await waitFor(() => expect(item("اطبع")).toHaveFocus());
        expect(onPress).not.toHaveBeenCalled();
        await holdKey(user, "Space", settle);
        expect(onPress).toHaveBeenCalledTimes(1);
        expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    });

    test.each([["an item", true], ["the menu's button", false]])("Enter held on %s for 5 seconds is one press @PART-237", async (_what, onItem) => {
        const clock = stopClock();
        const onPress = vi.fn();
        const {user} = await show(<Menu of="علي حسن" items={[{id: "print", label: "اطبع", onPress}, {id: "note", label: "أضف ملاحظة", onPress: nothing}]}/>);
        if (onItem) {
            await enter(user, menuOf("علي حسن"));
            await waitFor(() => expect(item("اطبع")).toHaveFocus());
        } else act(() => menuOf("علي حسن").focus());
        await user.keyboard("{Enter>}");
        for (let i = 0; i < 10; i++) {
            await clock.pass(500);
            await repeatEnter();
        }
        await user.keyboard("{/Enter}");
        expect(onPress).toHaveBeenCalledTimes(onItem ? 1 : 0);
        expect(screen.queryAllByRole("menu"), "the menu is open").toHaveLength(onItem ? 0 : 1);
    });
});
