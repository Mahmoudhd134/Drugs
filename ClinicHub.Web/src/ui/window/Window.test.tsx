import {act, screen, waitFor, within} from "@testing-library/react";
import type {UserEvent} from "@testing-library/user-event";
import {useState} from "react";
import {describe, expect, test, vi} from "vitest";
import {Button} from "../button/Button.tsx";
import {ChoiceField} from "../field/ChoiceField.tsx";
import {TextField} from "../field/TextField.tsx";
import {Held} from "../testHeld.tsx";
import {alerts, anAnswer, expectInOrder, pressBeside, show, stopClock} from "../../test/testUi.tsx";
import type {Done, Press} from "../types.ts";
import type {WindowProps} from "./types.ts";
import {Window} from "./Window.tsx";

const TITLE = "إيقاف دخول منى إلى «عيادة النور»؟";
const theWindow = () => screen.findByRole("dialog", {name: TITLE});
const button = (name: string) => screen.getByRole("button", {name});

const Fields = () => <>
    <Held start="">{(value, set) => <TextField label="السبب" value={value} onChange={set}/>}</Held>
    <Held<string | null> start={null}>{(value, set) => <ChoiceField label="متى" options={[{value: "now", label: "الآن"}, {value: "later", label: "غدًا"}]} value={value} onChange={set}/>}</Held>
</>;

const showWindow = async ({onPress = vi.fn(), danger, ...props}: Partial<WindowProps> & { onPress?: Press; danger?: boolean } = {}) => {
    const onClose = vi.fn();
    const shown = await show(
        <Window open onClose={onClose} title={TITLE} act={{label: "أوقف الدخول", onPress, danger}} {...props}>{props.children ?? "كل ما سُجّل باسم منى يبقى."}</Window>);
    return {...shown, onPress, onClose, dialog: await theWindow()};
};

const WAYS_OUT: [way: string, leave: (user: UserEvent, dialog: HTMLElement) => Promise<void>][] = [
    ["Esc", user => user.keyboard("{Escape}")],
    ["the close button", user => user.click(button("إغلاق"))],
    ["«ليس الآن»", user => user.click(button("ليس الآن"))],
];

describe("Window @area:ux", () => {
    test("a dialog named by its title, with the focus on the title @PART-090", async () => {
        const {dialog} = await showWindow();
        const title = within(dialog).getByRole("heading", {name: TITLE});
        await waitFor(() => expect(title).toHaveFocus());
        expect(dialog).toHaveTextContent("كل ما سُجّل باسم منى يبقى.");
    });

    test.each([[undefined, "ليس الآن"], ["اتركها", "اتركها"]])("for good, with the leaving words %s: the focus is on «%s» @PART-090", async (leave, name) => {
        await showWindow({forGood: true, danger: true, leave});
        await waitFor(() => expect(button(name)).toHaveFocus());
    });

    test.each([["dangerous", {danger: true}], ["for good", {danger: true, forGood: true}]])("%s, just opened: Enter does nothing harmful @PART-091", async (_what, props) => {
        const {user, dialog, onPress} = await showWindow(props);
        await waitFor(() => expect(dialog).toContainElement(document.activeElement as HTMLElement));
        await user.keyboard("{Enter}");
        expect(onPress).not.toHaveBeenCalled();
    });

    test("Enter in a field or a choice doesn't do the act; on its button it does, once @PART-092", async () => {
        const answer = anAnswer();
        const {user, onPress, onClose} = await showWindow({danger: true, onPress: vi.fn(() => answer.promise), children: <Fields/>});
        await user.type(screen.getByLabelText("السبب"), "سافرت{Enter}");
        await user.click(screen.getByRole("radio", {name: "الآن"}));
        await user.keyboard("{Enter}");
        expect(onPress).not.toHaveBeenCalled();
        for (let i = 0; i < 6 && document.activeElement !== button("أوقف الدخول"); i++) await user.tab();
        expect(button("أوقف الدخول")).toHaveFocus();
        await user.keyboard("{Enter}");
        await user.keyboard("{Enter}");
        expect(onPress).toHaveBeenCalledTimes(1);
        expect(onClose).not.toHaveBeenCalled();
    });

    test.each([["dangerous", true], ["ordinary", false]])("Enter in the PIN of a window with a %s act does it, once; in the field beside it nothing @PART-093", async (_what, danger) => {
        const answer = anAnswer();
        const {user, onPress} = await showWindow({
            danger,
            onPress: vi.fn(() => answer.promise),
            children: <>
                <Held start="">{(value, set) => <TextField label="السبب" value={value} onChange={set}/>}</Held>
                <Held start="">{(value, set) => <TextField label="الرقم السري" kind="pin" value={value} onChange={set}/>}</Held>
            </>,
        });
        await user.type(screen.getByLabelText("السبب"), "سافرت{Enter}");
        await user.type(screen.getByLabelText("الرقم السري"), "1234");
        expect(onPress).not.toHaveBeenCalled();
        await user.keyboard("{Enter}");
        await user.keyboard("{Enter}");
        expect(onPress).toHaveBeenCalledTimes(1);
    });

    test.each(WAYS_OUT)("%s closes it and changes nothing @PART-094", async (_way, leave) => {
        const {user, dialog, onPress, onClose} = await showWindow({typed: true});
        await leave(user, dialog);
        await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
        expect(onPress).not.toHaveBeenCalled();
    });

    test("a press outside closes it only when nothing was typed @PART-095", async () => {
        const onClose = vi.fn();
        const drawn = (typed: boolean) => <Window open onClose={onClose} title={TITLE} typed={typed} act={{label: "أوقف الدخول", onPress: vi.fn()}}>تبقى سجلاتها.</Window>;
        const {user, again} = await show(drawn(true));
        const dialog = await theWindow();
        await pressBeside(user, dialog);
        expect(onClose).not.toHaveBeenCalled();
        again(drawn(false));
        await pressBeside(user, dialog);
        await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    });

    test.each([
        ["what opened it", false, () => button("أوقف دخول منى")],
        ["the page's heading when that is gone", true, () => screen.getByRole("heading", {level: 1, name: "الموظفون"})],
    ])("closed, the focus is on %s @PART-097", async (_what, gone, place) => {
        const Page = () => {
            const [open, setOpen] = useState(false);
            const [stopped, setStopped] = useState(false);
            const done = () => {
                setOpen(false);
                setStopped(gone);
            };
            return <main>
                <h1>الموظفون</h1>
                {!stopped && <Button onPress={() => setOpen(true)}>أوقف دخول منى</Button>}
                <Window open={open} onClose={() => setOpen(false)} title={TITLE} act={{label: "أوقف الدخول", onPress: done}}>تبقى سجلاتها.</Window>
            </main>;
        };
        const {user} = await show(<Page/>);
        await user.tab();
        await user.keyboard("{Enter}");
        await theWindow();
        await user.click(button("أوقف الدخول"));
        await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
        await waitFor(() => expect(place()).toHaveFocus());
    });

    test.each([...WAYS_OUT, ["a press outside", pressBeside] as (typeof WAYS_OUT)[number]])("while the act works, %s doesn't close it, and the act isn't done twice @PART-102", async (_way, leave) => {
        const answer = anAnswer();
        const {user, dialog, onPress, onClose} = await showWindow({onPress: vi.fn(() => answer.promise)});
        await user.click(button("أوقف الدخول"));
        await leave(user, dialog);
        await user.click(button("أوقف الدخول"));
        expect(onClose).not.toHaveBeenCalled();
        expect(onPress).toHaveBeenCalledTimes(1);
        expect(await theWindow()).toBeInTheDocument();
        await answer.come("notDone");
        await leave(user, dialog);
        await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    });

    test.each([["ar", "لا يمكن الرجوع."], ["en", "This can't be undone."]] as const)("%s: only a window for good says «%s», alone above the buttons @PART-103", async (lang, words) => {
        const drawn = (forGood: boolean) => (
            <Window open onClose={vi.fn()} title={TITLE} forGood={forGood} act={{label: "احذف الحساب", onPress: vi.fn(), danger: true}}><p>لم يُستعمل الحساب.</p></Window>
        );
        const {again} = await show(drawn(true), {lang});
        const dialog = await theWindow();
        expectInOrder(within(dialog).getByText("لم يُستعمل الحساب."), within(dialog).getByText(words), button("احذف الحساب"));
        again(drawn(false));
        expect(screen.queryByText(words)).not.toBeInTheDocument();
    });
});

describe("An act of a window that wasn't done @area:ux", () => {
    const SENTENCES = {notDone: "لم يُحفظ. حاول مرة أخرى.", unknown: "لا نعرف هل حُفظ. تأكد قبل أن تكرر."};

    test.each(["notDone", "unknown"] as const)("%s: its sentence stands above the buttons and is read out, and the window stays until the page takes it away @PART-199", async outcome => {
        const answers = [anAnswer<Done>(), anAnswer<Done>()];
        const onClose = vi.fn();
        const onPress = vi.fn();
        const Page = () => {
            const [error, setError] = useState<string>();
            const stop = async (): Promise<Done> => {
                onPress();
                setError(undefined);
                const ended = await answers[onPress.mock.calls.length - 1].promise;
                if (ended) setError(SENTENCES[ended]);
                return ended;
            };
            return <Window open onClose={onClose} title={TITLE} error={error} act={{label: "أوقف الدخول", onPress: stop}}><p>كل ما سُجّل باسم منى يبقى.</p></Window>;
        };
        const {user} = await show(<Page/>);
        const dialog = await theWindow();
        expect(alerts()).toEqual([]);
        await user.click(button("أوقف الدخول"));
        expect(alerts()).toEqual([]);
        await answers[0].come(outcome);

        await waitFor(() => expect(alerts()).toEqual([SENTENCES[outcome]]));
        const sentence = within(dialog).getByText(SENTENCES[outcome]);
        expect(sentence).toBeVisible();
        expectInOrder(within(dialog).getByText("كل ما سُجّل باسم منى يبقى."), sentence, button("أوقف الدخول"), button("ليس الآن"));
        expect(onClose).not.toHaveBeenCalled();
        // What nobody knows isn't done again at once (A15)
        if (outcome === "unknown") return;

        await user.click(button("أوقف الدخول"));
        expect(onPress).toHaveBeenCalledTimes(2);
        expect(screen.queryByText(SENTENCES[outcome])).not.toBeInTheDocument();
        expect(alerts()).toEqual([]);
        expect(await theWindow()).toBe(dialog);
    });
});

describe("After a window @area:ux", () => {
    const Page = ({done}: { done: () => void }) => {
        const [open, setOpen] = useState(false);
        const act = () => {
            done();
            setOpen(false);
        };
        return <>
            <Button onPress={() => setOpen(true)}>أوقف منى</Button>
            <Window open={open} onClose={() => setOpen(false)} title={TITLE} act={{label: "أوقف الدخول", onPress: act}}>كل ما سُجّل باسم منى يبقى.</Window>
        </>;
    };
    const showPage = async () => {
        const clock = stopClock();
        const done = vi.fn();
        const {user} = await show(<Page done={done}/>);
        await user.tab();
        await user.keyboard("{Enter}");
        await clock.pass(500);
        expect(screen.getByRole("dialog", {name: TITLE})).toBeInTheDocument();
        return {clock, user, done};
    };
    const expectClosedOn = (opener: string) => {
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        expect(button(opener)).toHaveFocus();
    };

    test("closed by its act: Enter 0.35 and 0.9 seconds later doesn't open it again; at 1 second it does @PART-192", async () => {
        const {clock, user, done} = await showPage();
        await act(async () => button("أوقف الدخول").focus());
        await user.keyboard("{Enter}");
        for (const wait of [350, 550]) {
            await clock.pass(wait);
            expectClosedOn("أوقف منى");
            await user.keyboard("{Enter}");
            await clock.pass(0);
            expectClosedOn("أوقف منى");
        }
        await clock.pass(100);
        await user.keyboard("{Enter}");
        await clock.pass(500);
        expect(screen.getByRole("dialog", {name: TITLE})).toBeInTheDocument();
        expect(done).toHaveBeenCalledTimes(1);
    });

    test("closed without its act: Enter opens it again as soon as it is closed @PART-192", async () => {
        const {clock, user, done} = await showPage();
        await user.keyboard("{Escape}");
        await clock.pass(350);
        expectClosedOn("أوقف منى");
        await user.keyboard("{Enter}");
        await clock.pass(500);
        expect(screen.getByRole("dialog", {name: TITLE})).toBeInTheDocument();
        expect(done).not.toHaveBeenCalled();
    });
});
