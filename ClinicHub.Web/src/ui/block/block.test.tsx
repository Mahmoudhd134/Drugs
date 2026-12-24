import {act, screen, waitFor, within} from "@testing-library/react";
import {Users} from "lucide-react";
import {useState} from "react";
import {describe, expect, test, vi} from "vitest";
import {alerts, anAnswer, leaveWithMouse, nextPress, plain, said, show} from "../../test/testUi.tsx";
import {directionOf} from "../../test/text.ts";
import {Button} from "../button/Button.tsx";
import {Frame} from "../frame/Frame.tsx";
import {PageTop} from "../frame/PageTop.tsx";
import {Line} from "../list/Line.tsx";
import {List} from "../list/List.tsx";
import type {Outcome} from "../types.ts";
import {EmptyBlock} from "./EmptyBlock.tsx";
import {ErrorBlock} from "./ErrorBlock.tsx";

// The empty and the error block: docs/design/ui-parts.md, docs/design/clinic-ui/reference/states.md S4 to S8.

const nothing = () => undefined;
const place = () => screen.getByTestId("place");

describe("EmptyBlock @area:ux", () => {
    test("the first time: one sentence and the button that starts it @PART-296", async () => {
        const onPress = vi.fn();
        const {user} = await show(<div data-testid="place"><EmptyBlock kind="first" text="ستظهر هنا خدمات العيادة وأسعارها." act={{label: "أضف خدمة", onPress}}/></div>);
        const start = screen.getByRole("button", {name: "أضف خدمة"});
        expect(plain(place().textContent)).toBe("ستظهر هنا خدمات العيادة وأسعارها.أضف خدمة");
        await user.click(start);
        expect(onPress).toHaveBeenCalledTimes(1);
    });

    test("for who may not start it: whom to ask, and no button @PART-296", async () => {
        await show(<div data-testid="place"><EmptyBlock kind="first" text="لا خدمات بعد. اطلب من مالك العيادة أن يضيفها."/></div>);
        expect(plain(place().textContent)).toBe("لا خدمات بعد. اطلب من مالك العيادة أن يضيفها.");
        expect(screen.queryByRole("button")).not.toBeInTheDocument();
        expect(screen.queryByRole("link")).not.toBeInTheDocument();
    });

    /** The deepest element whose whole text is this one. */
    const partOf = (text: string) => {
        const found = [...place().querySelectorAll("*")].reverse().find(element => plain(element.textContent) === text);
        if (!found) throw new Error(`«${text}» isn't a text of its own in: ${place().innerHTML}`);
        return found;
    };
    test.each([
        ["ar", "لا مريض باسم «Aly Hassen»", "Aly Hassen", "ltr"], ["en", "No patient called “علي حسسن”", "علي حسسن", "rtl"],
    ] as const)("%s: a search that found nothing says what was searched, in its own direction, and offers the next step with it @PART-297", async (lang, text, searched, direction) => {
        const onPress = vi.fn();
        const {user} = await show(<div data-testid="place"><EmptyBlock kind="nothingFound" text={text} act={{label: `+ ${searched}`, onPress: () => onPress(searched)}}/></div>, {lang});
        expect(partOf(text)).toBeVisible();
        expect(directionOf(partOf(searched))).toBe(direction);
        await user.click(screen.getByRole("button", {name: said(`+ ${searched}`)}));
        expect(onPress.mock.calls).toEqual([[searched]]);
    });

    test.each([["", undefined], [", also when the page gives an act", {label: "أضف", onPress: nothing}]])("all is done: one calm line, no button%s, and nothing that alarms @PART-297", async (_also, act) => {
        await show(<div data-testid="place"><EmptyBlock kind="allDone" text="لا أحد ينتظر." act={act}/></div>);
        expect(plain(place().textContent)).toBe("لا أحد ينتظر.");
        expect(screen.queryByRole("button")).not.toBeInTheDocument();
        expect(alerts()).toEqual([]);
    });
});

const TEXTS = {
    ar: {tryAgain: "حاول مرة أخرى", part: "لم نستطع عرض هذا الجزء.", page: "لم نستطع عرض هذه الصفحة."},
    en: {tryAgain: "Try again", part: "We couldn't show this part.", page: "We couldn't show this page."},
};

describe("ErrorBlock @area:ux", () => {
    const t = TEXTS.ar;
    /** A part of a page that failed; each answer of `tryAgain` that is done brings its lines. */
    const Failed = ({tryAgain}: { tryAgain: () => Promise<Outcome> }) => {
        const [failed, setFailed] = useState(true);
        return (
            <>
                <section>
                    <h2>المرضى</h2>
                    {failed ? <ErrorBlock onTryAgain={async () => {
                        const outcome = await tryAgain();
                        if (!outcome) setFailed(false);
                        return outcome;
                    }}/> : <List label="المرضى"><Line id={1} name="علي حسن"/></List>}
                </section>
                <Button onPress={nothing}>اطبع القائمة</Button>
            </>
        );
    };
    const again = () => screen.getByRole("button", {name: t.tryAgain});
    const showFailed = async () => {
        const answers = [anAnswer(), anAnswer()];
        const tryAgain = vi.fn(() => answers[tryAgain.mock.calls.length - 1].promise);
        return {...await show(<Failed tryAgain={tryAgain}/>), answers, tryAgain};
    };

    test.each(["ar", "en"] as const)("%s: its sentence is read out: a general one, or what the page says @PART-298", async lang => {
        const {again: drawAgain} = await show(<ErrorBlock onTryAgain={nothing}/>, {lang});
        expect(alerts()).toEqual([TEXTS[lang].part]);
        expect(screen.getByRole("button", {name: TEXTS[lang].tryAgain})).toBeInTheDocument();
        drawAgain(<ErrorBlock text="لم نستطع عرض قائمة اليوم." onTryAgain={nothing}/>);
        expect(alerts()).toEqual(["لم نستطع عرض قائمة اليوم."]);
    });

    test("pressed again and again while it asks, by mouse and by key, it asks once @PART-298", async () => {
        const {user, tryAgain, answers} = await showFailed();
        await user.click(again());
        await user.click(again());
        nextPress();
        leaveWithMouse();
        await user.click(again());
        await user.keyboard("{Enter} ");
        expect(tryAgain).toHaveBeenCalledTimes(1);
        await answers[0].come("notDone");
        await waitFor(() => expect(again()).not.toHaveAttribute("aria-busy", "true"));
        await user.keyboard("{Enter}");
        expect(tryAgain, "it failed again: it asks anew").toHaveBeenCalledTimes(2);
    });

    test("it fails again: the block stays, the focus is still on its button @PART-298", async () => {
        const {user, answers} = await showFailed();
        act(() => again().focus());
        await user.keyboard("{Enter}");
        await answers[0].come("notDone");
        expect(again()).toHaveFocus();
        expect(alerts()).toEqual([t.part]);
        expect(screen.queryByRole("list")).not.toBeInTheDocument();
    });

    /** What the alert is given to read out from now on; its text of before isn't read again. */
    const readOut = () => {
        const heard: string[] = [];
        new MutationObserver(records => {
            const changed = new Set(records.map(({target}) => (target instanceof Element ? target : target.parentElement)?.closest("[role=alert]")));
            for (const alert of changed) if (alert) heard.push(plain(alert.textContent));
        }).observe(document.body, {subtree: true, childList: true, characterData: true});
        return heard;
    };

    test("each time it fails again its sentence is read out anew @PART-298", async () => {
        const {user, answers, tryAgain} = await showFailed();
        const heard = readOut();
        await user.click(again());
        await waitFor(() => expect(tryAgain).toHaveBeenCalledTimes(1));
        expect(heard, "while it asks nothing is said").toEqual([]);
        await answers[0].come("notDone");
        await waitFor(() => expect(heard).toEqual([t.part]));
        nextPress();
        await user.click(again());
        await answers[1].come("notDone");
        await waitFor(() => expect(heard).toEqual([t.part, t.part]));
        expect(alerts(), "it stands there once").toEqual([t.part]);
    });

    test("it comes back: the focus is on the heading above @PART-298", async () => {
        const {user, answers} = await showFailed();
        act(() => again().focus());
        await user.keyboard("{Enter}");
        await answers[0].come();
        expect(await screen.findByRole("list", {name: "المرضى"})).toBeInTheDocument();
        await waitFor(() => expect(screen.getByRole("heading", {name: "المرضى"})).toHaveFocus());
        expect(alerts()).toEqual([]);
    });

    test("it comes back after the person went on: the focus stays where they are @PART-298", async () => {
        const {user, answers} = await showFailed();
        act(() => again().focus());
        await user.keyboard("{Enter}");
        await user.tab();
        const elsewhere = screen.getByRole("button", {name: "اطبع القائمة"});
        expect(elsewhere).toHaveFocus();
        await answers[0].come();
        expect(await screen.findByRole("list", {name: "المرضى"})).toBeInTheDocument();
        expect(elsewhere).toHaveFocus();
    });

    test.each(["ar", "en"] as const)("%s: a whole page that failed: the frame stays, what happened, one button, no code and no technical word @PART-299", async lang => {
        const onTryAgain = vi.fn();
        const {user} = await show(
            <Frame clinic={{name: "عيادة النور", letter: "ن"}} destinations={[{id: "1", label: "المرضى", icon: Users, href: "/1"}]} current="1" onNavigate={nothing} person="سارة">
                <PageTop title="المرضى"/>
                <ErrorBlock size="page" onTryAgain={onTryAgain}/>
            </Frame>, {lang});
        expect(screen.getByRole("banner")).toHaveTextContent("عيادة النور");
        expect(screen.getAllByRole("navigation").length).toBeGreaterThan(0);
        const main = screen.getByRole("main");
        expect(alerts()).toEqual([TEXTS[lang].page]);
        expect(within(main).getAllByRole("button").map(button => plain(button.textContent))).toEqual([TEXTS[lang].tryAgain]);
        expect(plain(main.textContent)).not.toMatch(/\d|error|server|network|undefined|null|خطأ|خادم|سيرفر/i);
        await user.click(within(main).getByRole("button"));
        expect(onTryAgain).toHaveBeenCalledTimes(1);
    });
});
