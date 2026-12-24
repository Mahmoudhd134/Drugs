import {screen, waitFor} from "@testing-library/react";
import {describe, expect, test, vi} from "vitest";
import {Held} from "../testHeld.tsx";
import {anAnswer, show} from "../../test/testUi.tsx";
import type {Outcome} from "../types.ts";
import {CheckboxField} from "./CheckboxField.tsx";
import {SwitchField} from "./SwitchField.tsx";

const showSwitch = async () => {
    const onChange = vi.fn();
    const shown = await show(<Held start={false}>{(on, set) => (
        <SwitchField label="الحجز من البيت" words={{on: "مفتوح", off: "مقفول"}} on={on} onChange={next => {
            onChange(next);
            set(next);
        }}/>
    )}</Held>);
    return {...shown, onChange, control: screen.getByRole("switch", {name: "الحجز من البيت"})};
};
const showCheckbox = async () => {
    const onChange = vi.fn();
    const shown = await show(<Held start={false}>{(checked, set) => (
        <CheckboxField label="بلّغ المريض" checked={checked} onChange={next => {
            onChange(next);
            set(next);
        }}/>
    )}</Held>);
    return {...shown, onChange, control: screen.getByRole("checkbox", {name: "بلّغ المريض"})};
};

describe("SwitchField @area:ux", () => {
    test("Space and Enter each turn it once, and it says its state in words too @PART-057", async () => {
        const {user, control, onChange} = await showSwitch();
        expect(control).toHaveAttribute("aria-checked", "false");
        expect(screen.getByText("مقفول")).toBeVisible();
        expect(screen.queryByText("مفتوح")).not.toBeInTheDocument();
        await user.tab();
        expect(control).toHaveFocus();
        await user.keyboard(" ");
        expect(onChange.mock.calls).toEqual([[true]]);
        expect(control).toHaveAttribute("aria-checked", "true");
        expect(screen.getByText("مفتوح")).toBeVisible();
        expect(screen.queryByText("مقفول")).not.toBeInTheDocument();
        await user.keyboard("{Enter}");
        expect(onChange.mock.calls).toEqual([[true], [false]]);
        expect(control).toHaveAttribute("aria-checked", "false");
    });

    test("a press on it or on its words turns it once @PART-057", async () => {
        const {user, control, onChange} = await showSwitch();
        await user.click(control);
        await user.click(screen.getByText("الحجز من البيت"));
        expect(onChange.mock.calls).toEqual([[true], [false]]);
    });
});

describe("SwitchField that waits for an answer @area:ux", () => {
    const showWaiting = async () => {
        const answers = [anAnswer(), anAnswer()];
        const onChange = vi.fn();
        const shown = await show(<Held start={false}>{(on, set) => (
            <SwitchField label="الحجز من البيت" words={{on: "مفتوح", off: "مقفول"}} on={on} onChange={async (next): Promise<Outcome> => {
                onChange(next);
                const outcome = await answers[onChange.mock.calls.length - 1].promise;
                if (!outcome) set(next);
                return outcome;
            }}/>
        )}</Held>);
        const marks = () => shown.container.querySelectorAll("svg").length;
        return {...shown, answers, onChange, marks, control: screen.getByRole("switch", {name: "الحجز من البيت"})};
    };
    const expectState = (control: HTMLElement, on: boolean) => {
        expect(control).toHaveAttribute("aria-checked", String(on));
        expect(screen.getByText(on ? "مفتوح" : "مقفول")).toBeVisible();
        expect(screen.queryByText(on ? "مقفول" : "مفتوح")).not.toBeInTheDocument();
    };

    test("it keeps its state, shows that it works and takes no press, until the answer comes @PART-202", async () => {
        const {user, answers, onChange, marks, control} = await showWaiting();
        const before = marks();
        await user.click(control);
        expectState(control, false);
        expect(marks(), "the turning mark").toBe(before + 1);
        await user.click(control);
        await user.click(screen.getByText("الحجز من البيت"));
        control.focus();
        await user.keyboard(" {Enter}");
        expect(onChange.mock.calls).toEqual([[true]]);

        await answers[0].come();
        await waitFor(() => expectState(control, true));
        expect(marks()).toBe(before);
        await user.click(control);
        expect(onChange.mock.calls).toEqual([[true], [false]]);
    });

    test.each(["notDone", "unknown"] as const)("answered %s: the state it had, and it can be pressed again at once @PART-202", async outcome => {
        const {user, answers, onChange, marks, control} = await showWaiting();
        const before = marks();
        await user.click(control);
        await answers[0].come(outcome);
        await waitFor(() => expect(marks()).toBe(before));
        expectState(control, false);
        await user.click(control);
        expect(onChange.mock.calls).toEqual([[true], [true]]);
    });

    test("an error nobody expected is reported once, and it can be pressed again @PART-202 @PART-187", async () => {
        const reported = vi.fn();
        vi.stubGlobal("reportError", reported);
        const {user, answers, onChange, control} = await showWaiting();
        await user.click(control);
        await answers[0].fail();
        await waitFor(() => expect(reported.mock.calls).toEqual([[new Error("no answer")]]));
        expectState(control, false);
        await user.click(control);
        expect(onChange).toHaveBeenCalledTimes(2);
    });
});

describe("CheckboxField @area:ux", () => {
    test("Space ticks it, Enter doesn't, and a press on its words does @PART-059", async () => {
        const {user, control, onChange} = await showCheckbox();
        await user.tab();
        expect(control).toHaveFocus();
        await user.keyboard("{Enter}");
        expect(onChange).not.toHaveBeenCalled();
        await user.keyboard(" ");
        expect(control).toBeChecked();
        await user.click(screen.getByText("بلّغ المريض"));
        expect(control).not.toBeChecked();
        expect(onChange.mock.calls).toEqual([[true], [false]]);
    });
});
