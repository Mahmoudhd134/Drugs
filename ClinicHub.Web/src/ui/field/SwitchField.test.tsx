import {screen} from "@testing-library/react";
import {describe, expect, test, vi} from "vitest";
import {Held} from "../testHeld.tsx";
import {show} from "../../test/testUi.tsx";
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
