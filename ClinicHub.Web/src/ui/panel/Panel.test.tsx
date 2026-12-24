import {act, screen, waitFor, within} from "@testing-library/react";
import type {UserEvent} from "@testing-library/user-event";
import {Users} from "lucide-react";
import {type ReactNode, useState} from "react";
import {describe, expect, test, vi} from "vitest";
import {Button} from "../button/Button.tsx";
import {SearchField} from "../field/SearchField.tsx";
import {SelectField} from "../field/SelectField.tsx";
import {TextField} from "../field/TextField.tsx";
import {Frame} from "../frame/Frame.tsx";
import {PageTop} from "../frame/PageTop.tsx";
import {Menu} from "../menu/Menu.tsx";
import {Held} from "../testHeld.tsx";
import {expectInOrder, show} from "../../test/testUi.tsx";
import {Window} from "../window/Window.tsx";
import {Panel} from "./Panel.tsx";

const thePanel = (name = "علي حسن") => screen.findByRole("complementary", {name});
const nothing = () => undefined;

const WithWindow = () => {
    const [open, setOpen] = useState(false);
    return <>
        <Button onPress={() => setOpen(true)}>ألغِ الحجز</Button>
        <Window open={open} onClose={() => setOpen(false)} title="إلغاء حجز علي؟" act={{label: "ألغِ الحجز الآن", onPress: nothing}}>يبقى ملفه.</Window>
    </>;
};
const OVER: [what: string, role: string, part: ReactNode, open: (user: UserEvent) => Promise<void>][] = [
    ["a menu", "menu", <Menu items={[{id: "print", label: "اطبع", onPress: nothing}]}/>, user => user.click(screen.getByRole("button", {name: "خيارات أكثر"}))],
    ["a window", "dialog", <WithWindow/>, user => user.click(screen.getByRole("button", {name: "ألغِ الحجز"}))],
    ["a list", "listbox", <SelectField label="المدة" options={[{value: 1, label: "يوم"}]} value={null} onChange={nothing}/>, user => user.click(screen.getByRole("combobox"))],
    [
        "the results of a search", "listbox",
        <Held start="">{(text, set) => <SearchField label="المريض" text={text} onTextChange={set} results={["علي حسن"]} keyOf={String} nameOf={String} show={String} onChoose={nothing}/>}</Held>,
        user => user.type(screen.getByRole("combobox"), "عل"),
    ],
];

describe("Panel @area:ux", () => {
    test("with fields: the focus is in the first one @PART-110", async () => {
        const drawn = (open: boolean) => (
            <Panel open={open} subject="1" onClose={nothing} title="حجز جديد" hasFields buttons={<Button onPress={nothing}>احجز</Button>}>
                <TextField label="الاسم" value="" onChange={nothing}/>
                <TextField label="التليفون" value="" onChange={nothing}/>
            </Panel>
        );
        const {again} = await show(drawn(false));
        expect(screen.queryByRole("complementary")).not.toBeInTheDocument();
        again(drawn(true));
        await thePanel("حجز جديد");
        await waitFor(() => expect(screen.getByLabelText("الاسم")).toHaveFocus());
    });

    test("without fields: the focus is on its title @PART-110", async () => {
        await show(<Panel open subject="1" onClose={nothing} title="علي حسن" buttons={<Button onPress={nothing}>غيّر الموعد</Button>}>موعده 5:30 م</Panel>);
        const title = within(await thePanel()).getByRole("heading", {name: "علي حسن"});
        await waitFor(() => expect(title).toHaveFocus());
    });

    test.each(OVER)("%s open over it: the first Esc closes that, the second the panel @PART-116", async (_what, role, part, open) => {
        const onClose = vi.fn();
        const {user} = await show(<Panel open subject="1" onClose={onClose} title="علي حسن">{part}</Panel>);
        await thePanel();
        await open(user);
        await screen.findByRole(role);
        await user.keyboard("{Escape}");
        await waitFor(() => expect(screen.queryByRole(role)).not.toBeInTheDocument());
        expect(onClose).not.toHaveBeenCalled();
        await waitFor(async () => expect(await thePanel()).toContainElement(document.activeElement as HTMLElement));
        await user.keyboard("{Escape}");
        await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    });

    test("the way back to the panel before it is the first of its buttons @PART-117", async () => {
        const onReturn = vi.fn();
        const {user} = await show(
            <Panel open subject="1" onClose={nothing} title="علي حسن" returnTo={{label: "ارجع إلى نعمة", onPress: onReturn}} buttons={<Button onPress={nothing}>احجز</Button>}>
                <Button onPress={nothing}>غيّر الموعد</Button>
            </Panel>);
        const panel = within(await thePanel());
        const back = panel.getByRole("button", {name: "ارجع إلى نعمة"});
        expectInOrder(panel.getByRole("button", {name: "غيّر الموعد"}), back, panel.getByRole("button", {name: "احجز"}));
        await user.click(back);
        expect(onReturn).toHaveBeenCalledTimes(1);
    });

    test.each([["an ordinary panel", false], ["the caller's panel", true]])("%s is a region named by its title @PART-117", async (_what, caller) => {
        await show(<Panel open subject="1" onClose={nothing} title="علي حسن" caller={caller} returnTo={{label: "ارجع إلى نعمة", onPress: nothing}}>موعده 5:30 م</Panel>);
        expect(await thePanel()).toHaveTextContent("موعده 5:30 م");
        expect(screen.getByRole("button", {name: "ارجع إلى نعمة"})).toBeInTheDocument();
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
});

describe("Panel of another person @area:ux", () => {
    const PEOPLE = ["علي حسن", "منى سعيد", "عادل كامل"];
    const List = ({facts = ""}) => {
        const [open, setOpen] = useState<string | null>(null);
        return <>
            <ul>{PEOPLE.map(name => <li key={name}><Button onPress={() => setOpen(name)}>{name}</Button></li>)}</ul>
            <Panel open={open !== null} subject={open ?? ""} title={open ?? ""} hasFields onClose={() => setOpen(null)}>
                <p>{facts}</p>
                <Held start="">{(value, set) => <TextField label="ملاحظة" value={value} onChange={set}/>}</Held>
            </Panel>
        </>;
    };
    const note = () => screen.getByLabelText("ملاحظة");

    test("the focus goes in as when it opened, what is inside is new, and closing returns to the line that opened the last one @PART-183", async () => {
        const {user} = await show(<List/>);
        await user.click(screen.getByRole("button", {name: "علي حسن"}));
        await waitFor(() => expect(note()).toHaveFocus());
        await user.keyboard("نصف كلمة");
        await user.click(screen.getByRole("button", {name: "عادل كامل"}));
        await thePanel("عادل كامل");
        await waitFor(() => expect(note()).toHaveFocus());
        expect(note()).toHaveValue("");
        await user.keyboard("{Escape}");
        await waitFor(() => expect(screen.queryByRole("complementary")).not.toBeInTheDocument());
        await waitFor(() => expect(screen.getByRole("button", {name: "عادل كامل"})).toHaveFocus());
    });

    test("the same person drawn again: the focus and what was typed stay @PART-183", async () => {
        const {user, again} = await show(<List/>);
        await user.click(screen.getByRole("button", {name: "علي حسن"}));
        await waitFor(() => expect(note()).toHaveFocus());
        await user.keyboard("نصف");
        const field = note();
        again(<List facts="وصل 5:40 م"/>);
        expect(await thePanel()).toHaveTextContent("وصل 5:40 م");
        expect(note()).toBe(field);
        expect(field).toHaveFocus();
        expect(field).toHaveValue("نصف");
    });

    test.each(["its content", "its buttons", "the way back"])("gone on to by a button in %s: closing returns the focus to the line that opened the panel @PART-233", async place => {
        const Following = () => {
            const [open, setOpen] = useState<string | null>(null);
            const next = {label: "التالي", onPress: () => setOpen("منى سعيد")};
            const button = <Button onPress={next.onPress}>{next.label}</Button>;
            return (
                <main>
                    <h1>مرضى اليوم</h1>
                    <ul>{PEOPLE.map(name => <li key={name}><Button onPress={() => setOpen(name)}>{name}</Button></li>)}</ul>
                    <Panel open={open !== null} subject={open ?? ""} title={open ?? ""} onClose={() => setOpen(null)}
                           buttons={place === "its buttons" && button} returnTo={place === "the way back" ? next : undefined}>
                        <p>موعده 5:30 م</p>
                        {place === "its content" && button}
                    </Panel>
                </main>
            );
        };
        const {user} = await show(<Following/>);
        await user.click(screen.getByRole("button", {name: "عادل كامل"}));
        await thePanel("عادل كامل");
        act(() => screen.getByRole("button", {name: "التالي"}).focus());
        await user.keyboard("{Enter}");
        const title = within(await thePanel("منى سعيد")).getByRole("heading", {name: "منى سعيد"});
        await waitFor(() => expect(title).toHaveFocus());
        await user.keyboard("{Escape}");
        await waitFor(() => expect(screen.queryByRole("complementary")).not.toBeInTheDocument());
        await waitFor(() => expect(screen.getByRole("button", {name: "عادل كامل"})).toHaveFocus());
    });
});

describe("A pressed button of a panel that goes away @area:ux", () => {
    const showGoing = async (after: ReactNode) => {
        const Going = () => {
            const [isGone, setGone] = useState(false);
            return (
                <Frame clinic={{name: "عيادة النور", letter: "ن"}} destinations={[{id: "1", label: "المرضى", icon: Users, href: "/1"}]} onNavigate={nothing} person="سارة">
                    <PageTop title="مرضى اليوم"/>
                    <Panel open subject="1" onClose={nothing} title="علي حسن">
                        {isGone ? after : <Button key="arrive" onPress={() => setGone(true)}>سجّل الوصول</Button>}
                    </Panel>
                </Frame>
            );
        };
        const {user} = await show(<Going/>);
        await thePanel();
        const pressed = screen.getByRole("button", {name: "سجّل الوصول"});
        act(() => pressed.focus());
        await user.keyboard("{Enter}");
        await waitFor(() => expect(pressed).not.toBeInTheDocument());
    };

    test("another button in its place: the focus is on it @PART-232", async () => {
        await showGoing(<Button key="enter" onPress={nothing}>أدخله الآن</Button>);
        await waitFor(() => expect(screen.getByRole("button", {name: "أدخله الآن"})).toHaveFocus());
    });

    test.each([["only words in its place", <p>وصل 5:40 م</p>], ["nothing in its place", null]])("%s: the focus is on the panel's heading @PART-232", async (_what, after) => {
        await showGoing(after);
        const title = within(await thePanel()).getByRole("heading", {name: "علي حسن"});
        await waitFor(() => expect(title).toHaveFocus());
    });
});
