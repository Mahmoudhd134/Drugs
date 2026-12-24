import {screen, waitFor} from "@testing-library/react";
import {useState} from "react";
import {describe, expect, test, vi} from "vitest";
import {Button} from "../button/Button.tsx";
import {PageTop} from "../frame/PageTop.tsx";
import {alerts, anAnswer, expectInOrder, isAway, listen, liveRegions, plain, show, stopClock} from "../../test/testUi.tsx";
import {ResultMessage} from "./ResultMessage.tsx";
import type {Result} from "./types.ts";

const nothing = () => undefined;
const ENTERED: Result = {id: 1, kind: "done", text: "دخل علي حسن.", act: {onPress: nothing}};
const LEFT: Result = {id: 2, kind: "done", text: "انتهى كشف منى.", act: {onPress: nothing}};
const FAILED: Result = {id: 3, kind: "failed", text: "لم يُحفظ السعر. حاول مرة أخرى."};
const UNKNOWN: Result = {id: 4, kind: "unknown", text: "لا نعرف هل حُفظ السعر. تأكد قبل أن تكرر.", act: {onPress: nothing}};
const button = (name: string) => screen.getByRole("button", {name});
const undo = () => screen.queryByRole("button", {name: "تراجع"});
const message = (result: Result | null, onClose: () => void = nothing) => <ResultMessage result={result} onClose={onClose}/>;
const sentence = (text: string) => screen.getAllByText(text)[0];
/** The message's own icon, the nearest to its sentence that isn't a button's. */
const iconOf = (text: string) => {
    for (let place: Element | null = sentence(text); place; place = place.parentElement) {
        const icon = [...place.querySelectorAll("svg")].find(svg => !svg.closest("button"));
        if (icon) return icon;
    }
    throw new Error(`No icon beside «${text}»`);
};

describe("ResultMessage @area:ux", () => {
    test("the number, the sentence, «تراجع», two next steps, close, in this order @PART-130", async () => {
        const onClose = vi.fn();
        const next = ["اطبع التذكرة", "افتح الملف", "احجز له"].map(label => ({label, onPress: vi.fn()}));
        const onUndo = vi.fn();
        const {user} = await show(message({...ENTERED, number: 5, act: {onPress: onUndo}, next}, onClose));
        expectInOrder(screen.getByText("5"), sentence("دخل علي حسن."), button("تراجع"), button("اطبع التذكرة"), button("افتح الملف"), button("إغلاق"));
        expect(screen.queryByRole("button", {name: "احجز له"})).not.toBeInTheDocument();
        expectInOrder(iconOf("دخل علي حسن."), screen.getByText("5"));
        expect(iconOf("دخل علي حسن.").closest(`[aria-hidden="true"]`)).not.toBeNull();
        await user.click(button("افتح الملف"));
        await user.click(button("إغلاق"));
        expect(next[1].onPress).toHaveBeenCalledTimes(1);
        expect(onClose).toHaveBeenCalledTimes(1);
        expect(onUndo).not.toHaveBeenCalled();
    });

    test("the way back in the page's own words @PART-130", async () => {
        await show(message({...ENTERED, act: {label: "أرجع القيمة السابقة: 300 ج", onPress: nothing}}));
        expect(button("أرجع القيمة السابقة: 300 ج")).toBeInTheDocument();
        expect(undo()).not.toBeInTheDocument();
    });

    test("it is there after 10 seconds, a minute and an hour, until the page takes it away @PART-134", async () => {
        const clock = stopClock();
        const onClose = vi.fn();
        const {again} = await show(message(ENTERED, onClose));
        for (const wait of [10_000, 50_000, 3_540_000]) {
            await clock.pass(wait);
            expect(sentence("دخل علي حسن.")).toBeVisible();
            expect(undo()).toBeInTheDocument();
        }
        expect(onClose).not.toHaveBeenCalled();
        again(message(null, onClose));
        await clock.pass(1_000);
        expect(undo()).not.toBeInTheDocument();
        expect(isAway("دخل علي حسن.")).toBe(true);
    });

    test("a second result: only it, with its own way back @PART-135", async () => {
        const first = vi.fn();
        const second = vi.fn();
        const {user, again} = await show(message({...ENTERED, act: {onPress: first}}));
        expect(undo()).toBeInTheDocument();
        again(message({...LEFT, act: {onPress: second}}));
        await waitFor(() => expect(screen.queryByText("دخل علي حسن.")).not.toBeInTheDocument());
        expect(sentence("انتهى كشف منى.")).toBeVisible();
        await user.click(button("تراجع"));
        expect(second).toHaveBeenCalledTimes(1);
        expect(first).not.toHaveBeenCalled();
    });

    test("one way back, called once, also pressed twice @PART-136", async () => {
        const answer = anAnswer();
        const onUndo = vi.fn(() => answer.promise);
        const {user} = await show(message({...ENTERED, text: "انتهى كشف مريم، وعلي عند الدكتور.", act: {onPress: onUndo}}));
        await user.dblClick(button("تراجع"));
        await user.keyboard("{Enter}");
        expect(onUndo).toHaveBeenCalledTimes(1);
    });

    test("one empty polite region from the start; each new id puts only its sentence in it @PART-139", async () => {
        const clock = stopClock();
        const {again} = await show(message(null));
        expect(liveRegions()).toHaveLength(1);
        expect(plain(liveRegions()[0].textContent)).toBe("");
        const heard = listen();
        const next = [{label: "اطبع التذكرة", onPress: nothing}];
        again(message({...ENTERED, next}));
        await clock.pass(1_000);
        expect(heard).toEqual(["دخل علي حسن."]);
        again(message({...ENTERED, next: [...next]}));
        await clock.pass(1_000);
        expect(heard).toHaveLength(1);
        again(message({...ENTERED, id: 9, next}));
        await clock.pass(1_000);
        expect(heard).toEqual(["دخل علي حسن.", "دخل علي حسن."]);
        again(message(LEFT));
        await clock.pass(1_000);
        expect(heard.slice(2)).toEqual(["انتهى كشف منى."]);
        expect(liveRegions()).toHaveLength(1);
    });

    test("an act that failed is an alert, and is not told politely as well @PART-140", async () => {
        const clock = stopClock();
        const {again} = await show(message(null));
        const heard = listen();
        again(message(FAILED));
        await clock.pass(1_000);
        expect(alerts()).toEqual(["لم يُحفظ السعر. حاول مرة أخرى."]);
        expect(heard).toEqual([]);
    });

    test.each([["ar", "حاول مرة أخرى", "تراجع"], ["en", "Try again", "Undo"]] as const)("%s: an act that failed offers «%s», never «%s» @PART-140", async (lang, again, undone) => {
        const onAgain = vi.fn();
        const {user} = await show(message({...FAILED, act: {onPress: onAgain}}), {lang});
        expect(screen.queryByRole("button", {name: undone})).not.toBeInTheDocument();
        await user.click(button(again));
        expect(onAgain).toHaveBeenCalledTimes(1);
    });

    test("done is no alert @PART-140", async () => {
        await show(message(ENTERED));
        expect(undo()).toBeInTheDocument();
        expect(alerts()).toEqual([]);
    });

    test("an answer that never came: neither done nor failed, its act checks, and it is there again when the part comes back @PART-141", async () => {
        const check = vi.fn();
        const {user, again} = await show(message(ENTERED));
        const done = iconOf(ENTERED.text).innerHTML;
        again(message(FAILED));
        const failed = iconOf(FAILED.text).innerHTML;
        const unknown = message({...UNKNOWN, act: {onPress: check}});
        again(unknown);
        const expectUnknown = () => {
            expect(sentence(UNKNOWN.text)).toBeVisible();
            expect(alerts()).toEqual([]);
            expect(undo()).not.toBeInTheDocument();
            expect(button("تأكد الآن")).toBeInTheDocument();
        };
        expectUnknown();
        expect([done, failed]).not.toContain(iconOf(UNKNOWN.text).innerHTML);
        again(null);
        expect(screen.queryByText(UNKNOWN.text)).not.toBeInTheDocument();
        again(unknown);
        expectUnknown();
        await user.click(button("تأكد الآن"));
        expect(check).toHaveBeenCalledTimes(1);
    });
});

describe("a result in the page's top row @area:ux", () => {
    const top = (result: Result | null) => (
        <PageTop title="قائمة اليوم" facts="7 ينتظرون" actions={<Button onPress={nothing}>حجز جديد</Button>} result={{result, onClose: nothing}}/>
    );

    test("it takes the place of the title and the facts, not of the page's button; they come back after it @PART-133", async () => {
        const {again} = await show(top(null));
        const expectTitle = () => {
            expect(screen.getByRole("heading", {level: 1, name: "قائمة اليوم"})).toBeVisible();
            expect(isAway("7 ينتظرون")).toBe(false);
        };
        expectTitle();
        again(top(ENTERED));
        expect(undo()).toBeInTheDocument();
        expect(isAway("قائمة اليوم")).toBe(true);
        expect(isAway("7 ينتظرون")).toBe(true);
        expect(button("حجز جديد")).toBeVisible();
        again(top(null));
        await waitFor(expectTitle);
        expect(undo()).not.toBeInTheDocument();
    });

    test("the back button stays beside it @PART-133", async () => {
        await show(<PageTop back={{children: "الموظفون", href: "/staff", onNavigate: nothing}} result={{result: ENTERED, onClose: nothing}}/>);
        expect(undo()).toBeInTheDocument();
        expect(screen.getByRole("link", {name: "الموظفون"})).toBeVisible();
    });

    test.each([["stays", false], ["leaves with the act", true]])("after an act by keyboard whose button %s, the focus isn't on «تراجع» @PART-137", async (_what, leaves) => {
        const clock = stopClock();
        const Page = () => {
            const [result, setResult] = useState<Result | null>(null);
            return <>
                {top(result)}
                {!(leaves && result) && <Button onPress={async () => setResult(ENTERED)}>أدخل علي</Button>}
            </>;
        };
        const {user} = await show(<Page/>);
        const enter = button("أدخل علي");
        for (let i = 0; i < 4 && document.activeElement !== enter; i++) await user.tab();
        expect(enter).toHaveFocus();
        await user.keyboard("{Enter}");
        await clock.pass(5_000);
        expect(undo()).toBeInTheDocument();
        expect(undo()).not.toHaveFocus();
        if (!leaves) expect(enter).toHaveFocus();
    });

    test.each([["تراجع", null], ["إغلاق", null], ["تراجع", LEFT]] as const)("«%s» pressed by keyboard and the message leaves (then: %j): the focus isn't lost @PART-138", async (name, then) => {
        const Page = () => {
            const [result, setResult] = useState<Result | null>(null);
            const leave = () => setResult(then);
            return <>
                <PageTop title="قائمة اليوم" result={{result: result && {...result, act: {onPress: leave}}, onClose: leave}}/>
                <Button onPress={() => setResult(ENTERED)}>أدخل علي</Button>
            </>;
        };
        const {user} = await show(<Page/>);
        await user.click(button("أدخل علي"));
        const pressed = button(name);
        for (let i = 0; i < 6 && document.activeElement !== pressed; i++) await user.tab();
        expect(pressed).toHaveFocus();
        await user.keyboard("{Enter}");
        await waitFor(() => expect(screen.queryByText("دخل علي حسن.")).not.toBeInTheDocument());
        await waitFor(() => expect(document.activeElement).not.toBe(document.body));
        expect(document.activeElement!.closest("[hidden], [inert]")).toBeNull();
        if (then) expect(document.activeElement!.tagName).not.toBe("BUTTON");
    });
});
