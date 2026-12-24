import {act, fireEvent, screen, waitFor} from "@testing-library/react";
import {CalendarPlus} from "lucide-react";
import {useState} from "react";
import {describe, expect, test, vi} from "vitest";
import {anAnswer, expectIcon, listen, nextPress, show, stopClock, tooltip} from "../../test/testUi.tsx";
import {MainButton} from "../frame/MainButton.tsx";
import {Button} from "./Button.tsx";
import {IconButton} from "./IconButton.tsx";
import {PressGuard} from "./PressGuard.tsx";
import type {Outcome} from "../types.ts";
import type {ButtonKind} from "./types.ts";

const theButton = (name = "احجز علي حسن") => screen.getByRole("button", {name});

describe("Button @area:ux", () => {
    test.each<ButtonKind>(["main", "money", "normal", "quiet", "danger"])("%s: a real button named by its words, that sends no form @PART-020", async kind => {
        const onPress = vi.fn();
        const onSubmit = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
        const {user} = await show(<form onSubmit={onSubmit}><Button kind={kind} icon={CalendarPlus} onPress={onPress}>احجز علي حسن</Button></form>);
        expect(theButton().tagName).toBe("BUTTON");
        expect(theButton()).toHaveAttribute("type", "button");
        expectIcon(theButton());
        await user.click(theButton());
        expect(onPress).toHaveBeenCalledTimes(1);
        expect(onSubmit).not.toHaveBeenCalled();
    });

    test("danger on a page has an icon, also when the page gives none @PART-020", async () => {
        await show(<Button kind="danger" onPress={vi.fn()}>أوقف الدخول</Button>);
        expectIcon(theButton("أوقف الدخول"));
    });

    test.each([["ar", "امسح السطر"], ["en", "Clear the line"]] as const)("%s: an icon alone is read by its name, and its tooltip shows the same @PART-022", async (lang, name) => {
        const onPress = vi.fn();
        const {user} = await show(<IconButton icon={CalendarPlus} name={name} onPress={onPress}/>, {lang});
        expectIcon(theButton(name));
        expect(tooltip(name)).toBeUndefined();
        await user.hover(theButton(name));
        await waitFor(() => expect(tooltip(name)).toBeDefined());
        await user.click(theButton(name));
        expect(onPress).toHaveBeenCalledTimes(1);
    });

    test("a button disabled without a reason can't be written @PART-025", () => {
        // Checked with the types: each line below fails there as soon as the part takes it
        const written = [
            // @ts-expect-error a disabled button says why
            <Button key="1" onPress={vi.fn()} disabled>احفظ</Button>,
            // @ts-expect-error a disabled button says why
            <IconButton key="2" onPress={vi.fn()} icon={CalendarPlus} name="احجز" disabled/>,
            // @ts-expect-error a disabled button says why
            <MainButton key="3" onPress={vi.fn()} disabled>احفظ</MainButton>,
        ];
        expect(written).toHaveLength(3);
    });

    test("disabled: reached by Tab, its reason beside it and tied to it, and no press does anything @PART-024", async () => {
        const onPress = vi.fn();
        const {user} = await show(<Button onPress={onPress} disabledReason="لم يتغير شيء">احفظ السعر</Button>);
        const button = theButton("احفظ السعر");
        expect(button).toHaveAttribute("aria-disabled", "true");
        expect(button).not.toHaveAttribute("disabled");
        expect(screen.getByText("لم يتغير شيء")).toBeVisible();
        expect(button).toHaveAccessibleDescription("لم يتغير شيء");
        await user.tab();
        expect(button).toHaveFocus();
        await user.keyboard("{Enter}");
        await user.keyboard(" ");
        await user.click(button);
        expect(onPress).not.toHaveBeenCalled();
    });

    test.each([
        ["ar", "ما زلنا نحاول. لا تضغط مرة أخرى."],
        ["en", "Still trying. Don't press again."],
    ] as const)("%s: no answer after 3 seconds is said once; at 2.9 seconds not yet @PART-027", async (lang, words) => {
        const clock = stopClock();
        const {user} = await show(<Button onPress={() => anAnswer().promise}>احجز علي حسن</Button>, {lang});
        const heard = listen();
        await user.click(theButton());
        await clock.pass(2_900);
        expect(screen.queryByText(words)).not.toBeInTheDocument();
        await clock.pass(100);
        expect(screen.getAllByText(words).length).toBeGreaterThan(0);
        await clock.pass(10_000);
        expect(heard.filter(text => text.includes(words))).toHaveLength(1);
    });

    test("an answer within 3 seconds: nothing is said later @PART-027", async () => {
        const clock = stopClock();
        const answer = anAnswer();
        const {user} = await show(<Button onPress={() => answer.promise}>احجز علي حسن</Button>);
        await user.click(theButton());
        await clock.pass(2_900);
        await answer.come();
        await clock.pass(5_000);
        expect(theButton()).toBeInTheDocument();
        expect(screen.queryByText("ما زلنا نحاول. لا تضغط مرة أخرى.")).not.toBeInTheDocument();
    });

    test("pressed again by mouse, touch, Enter and Space while it works: once @PART-030", async () => {
        const answer = anAnswer();
        const onPress = vi.fn(() => answer.promise);
        const {user} = await show(<Button onPress={onPress}>احجز علي حسن</Button>);
        await user.click(theButton());
        await user.click(theButton());
        await user.pointer({keys: "[TouchA]", target: theButton()});
        await user.keyboard("{Enter}");
        await user.keyboard(" ");
        expect(onPress).toHaveBeenCalledTimes(1);
        await answer.come();
        nextPress();
        await user.click(theButton());
        expect(onPress).toHaveBeenCalledTimes(2);
    });

    test("two presses before anything is drawn again: once @PART-030", async () => {
        const onPress = vi.fn(() => anAnswer().promise);
        await show(<Button onPress={onPress}>احجز علي حسن</Button>);
        act(() => {
            theButton().click();
            theButton().click();
        });
        expect(onPress).toHaveBeenCalledTimes(1);
    });

    test("working for the page's own reason: presses do nothing @PART-030", async () => {
        const onPress = vi.fn();
        const {user} = await show(<Button onPress={onPress} working>احجز علي حسن</Button>);
        expect(theButton()).toHaveAttribute("aria-busy", "true");
        await user.click(theButton());
        await user.keyboard("{Enter}");
        expect(onPress).not.toHaveBeenCalled();
    });
});

const Lines = ({onEnter}: { onEnter: (name: string) => Outcome | Promise<Outcome> }) => (
    <PressGuard>
        <ul>
            {["علي حسن", "منى سعيد"].map(name => (
                <li key={name} data-line=""><Button size="line" name={`أدخل ${name}`} onPress={() => onEnter(name)}>أدخل</Button></li>
            ))}
        </ul>
    </PressGuard>
);

/** Enter kept down: the browser repeats the key, and each repeat nobody stops presses the focused button. */
const repeatEnter = () => act(async () => {
    const focused = document.activeElement as HTMLElement;
    if (fireEvent.keyDown(focused, {key: "Enter", code: "Enter", repeat: true})) focused.click();
});

describe("PressGuard @area:ux", () => {
    test.each([["Enter", "{Enter}"], ["Space", " "]])("%s 0.9 seconds after an act that ended well does nothing on any line; at 1 second it acts @PART-034", async (_key, key) => {
        const clock = stopClock();
        const onEnter = vi.fn(async () => undefined);
        const {user} = await show(<Lines onEnter={onEnter}/>);
        await user.tab();
        await user.keyboard(key);
        expect(onEnter.mock.calls).toEqual([["علي حسن"]]);
        await clock.pass(900);
        await user.keyboard(key);
        await user.tab();
        expect(theButton("أدخل منى سعيد")).toHaveFocus();
        await user.keyboard(key);
        expect(onEnter).toHaveBeenCalledTimes(1);
        await clock.pass(100);
        await user.keyboard(key);
        expect(onEnter.mock.calls).toEqual([["علي حسن"], ["منى سعيد"]]);
    });

    test("the second counts from the answer, not from the press @PART-034", async () => {
        const clock = stopClock();
        const answer = anAnswer();
        const onEnter = vi.fn(() => answer.promise);
        const {user} = await show(<Lines onEnter={onEnter}/>);
        await user.tab();
        await user.keyboard("{Enter}");
        await clock.pass(2_000);
        await answer.come();
        await clock.pass(900);
        await user.keyboard("{Enter}");
        expect(onEnter).toHaveBeenCalledTimes(1);
    });

    test.each([
        ["an act done at once", () => undefined],
        ["an act with an answer", async () => undefined],
    ])("Enter held for 5 seconds, %s: once @PART-035", async (_what, act) => {
        const clock = stopClock();
        const onEnter = vi.fn(act);
        const {user} = await show(<Lines onEnter={onEnter}/>);
        await user.tab();
        await user.keyboard("{Enter>}");
        for (let i = 0; i < 10; i++) {
            await clock.pass(500);
            await repeatEnter();
        }
        await user.keyboard("{/Enter}");
        expect(onEnter).toHaveBeenCalledTimes(1);
    });

    test("an act that isn't done: the same button, in its place, acts again at once by mouse @PART-037", async () => {
        const clock = stopClock();
        const answer = anAnswer();
        const onEnter = vi.fn<(name: string) => Promise<Outcome>>().mockReturnValueOnce(answer.promise).mockResolvedValue(undefined);
        const {user} = await show(<Lines onEnter={onEnter}/>);
        const button = theButton("أدخل علي حسن");
        await user.click(button);
        await answer.come("notDone");
        await clock.pass(0);
        expect(theButton("أدخل علي حسن")).toBe(button);
        expect(button).not.toHaveAttribute("aria-busy", "true");
        await user.click(button);
        expect(onEnter.mock.calls).toEqual([["علي حسن"], ["علي حسن"]]);
    });
});

describe("A pressed button that goes away @area:ux", () => {
    const atOnce = (): void => undefined;
    const afterAnAnswer = (): Promise<void> => Promise.resolve();
    const Arrivals = ({answer, guarded}: { answer: () => void | Promise<void>; guarded: boolean }) => {
        const [names, setNames] = useState(["علي حسن", "منى سعيد", "عادل كامل"]);
        const arrive = (name: string) => {
            const goes = () => setNames(now => now.filter(one => one !== name));
            const answered = answer();
            return answered ? answered.then(goes) : goes();
        };
        const list = (
            <ul>
                {names.map(name => <li key={name} data-line=""><Button size="line" name={`وصل ${name}`} onPress={() => arrive(name)}>وصل</Button></li>)}
            </ul>
        );
        return <section aria-labelledby="waiting"><h2 id="waiting" tabIndex={-1}>المنتظرون</h2>{guarded ? <PressGuard>{list}</PressGuard> : list}</section>;
    };

    test.each(([
        ["at once, in a list", atOnce, false], ["after an answer, in a list", afterAnAnswer, false],
        ["at once, in a guard", atOnce, true], ["after an answer, in a guard", afterAnAnswer, true],
    ] as const).flatMap(([when, answer, guarded]) => (["keyboard", "mouse"] as const).map(way => ({when, answer, guarded, way}))))(
        "$when, by $way: the focus goes to what took its place @PART-196", async ({answer, guarded, way}) => {
            const {user} = await show(<Arrivals answer={answer} guarded={guarded}/>);
            if (way === "mouse") await user.click(theButton("وصل علي حسن"));
            else {
                await user.tab();
                await user.keyboard("{Enter}");
            }
            await waitFor(() => expect(theButton("وصل منى سعيد")).toHaveFocus());
        });

    test("nothing took its place: the focus goes to the section's heading @PART-196", async () => {
        const Once = () => {
            const [there, setThere] = useState(true);
            return (
                <main>
                    <h1>مرضى اليوم</h1>
                    <section aria-labelledby="left"><h2 id="left">باقٍ من الأمس</h2>{there && <Button onPress={() => setThere(false)}>أغلق اليوم</Button>}</section>
                </main>
            );
        };
        const {user} = await show(<Once/>);
        await user.tab();
        await user.keyboard("{Enter}");
        await waitFor(() => expect(screen.getByRole("heading", {name: "باقٍ من الأمس"})).toHaveFocus());
    });
});
