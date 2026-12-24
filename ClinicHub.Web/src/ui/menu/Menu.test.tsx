import {screen, waitFor, within} from "@testing-library/react";
import {useState} from "react";
import {describe, expect, test, vi} from "vitest";
import {Ban, Pencil} from "lucide-react";
import {Button} from "../button/Button.tsx";
import {anAnswer, expectIcon, expectInOrder, plain, said, show} from "../../test/testUi.tsx";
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
