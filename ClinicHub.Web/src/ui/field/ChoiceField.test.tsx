import {screen, within} from "@testing-library/react";
import {describe, expect, test, vi} from "vitest";
import {Button} from "../button/Button.tsx";
import {Held} from "../testHeld.tsx";
import {show} from "../../test/testUi.tsx";
import {ChoiceField} from "./ChoiceField.tsx";

const OPTIONS = [
    {value: 1, label: "كشف"}, {value: 2, label: "إعادة", note: "آخر كشف من 8 أيام"}, {value: 3, label: "استشارة"},
    {value: 4, label: "متابعة"}, {value: 5, label: "جلسة"},
];
const group = () => screen.getByRole("radiogroup", {name: "نوع الزيارة"});
const option = (name: string) => within(group()).getByRole("radio", {name});
const chosen = () => within(group()).queryAllByRole("radio", {checked: true});

const showField = async (count = 5, {lang = "ar", help, error}: { lang?: "ar" | "en"; help?: string; error?: string } = {}) => {
    const onChange = vi.fn();
    const shown = await show(<>
        <Held<number | null> start={null}>{(value, set) => (
            <ChoiceField label="نوع الزيارة" options={OPTIONS.slice(0, count)} help={help} error={error} value={value} onChange={next => {
                onChange(next);
                set(next);
            }}/>
        )}</Held>
        <Button onPress={vi.fn()}>احفظ</Button>
    </>, {lang});
    return {...shown, onChange};
};

describe("ChoiceField @area:ux", () => {
    test.each([2, 3, 4, 5])("%d choices: all show @PART-049", async count => {
        await showField(count);
        expect(within(group()).getAllByRole("radio")).toHaveLength(count);
        for (const {label} of OPTIONS.slice(0, count)) expect(option(label)).toBeInTheDocument();
        expect(option("إعادة")).toHaveAccessibleDescription("آخر كشف من 8 أيام");
    });

    test.each([["ar", "{ArrowLeft}", "{ArrowRight}"], ["en", "{ArrowRight}", "{ArrowLeft}"]] as const)("%s: one Tab enters, %s goes on and %s back, choosing, and the next Tab leaves @PART-049", async (lang, on, back) => {
        const {user, onChange} = await showField(3, {lang});
        await user.tab();
        expect(option("كشف")).toHaveFocus();
        await user.keyboard(on);
        expect(option("إعادة")).toHaveFocus();
        expect(option("إعادة")).toBeChecked();
        await user.keyboard("{ArrowDown}");
        expect(option("استشارة")).toBeChecked();
        await user.keyboard("{ArrowUp}");
        expect(option("إعادة")).toBeChecked();
        await user.keyboard(back);
        expect(option("كشف")).toBeChecked();
        expect(chosen()).toHaveLength(1);
        expect(onChange.mock.calls).toEqual([[2], [3], [2], [1]]);
        await user.tab();
        expect(screen.getByRole("button", {name: "احفظ"})).toHaveFocus();
        await user.tab({shift: true});
        expect(option("كشف")).toHaveFocus();
    });

    test("without a value none is chosen, also when Tab enters it, and that is no error @PART-050", async () => {
        const {user, onChange} = await showField();
        expect(chosen()).toEqual([]);
        await user.tab();
        await user.tab();
        expect(chosen()).toEqual([]);
        expect(onChange).not.toHaveBeenCalled();
        expect(group()).not.toHaveAttribute("aria-invalid", "true");
        expect(within(group()).getAllByRole("radio").filter(radio => radio.getAttribute("aria-invalid") === "true")).toEqual([]);
        await user.click(screen.getByText("استشارة"));
        expect(onChange.mock.calls).toEqual([[3]]);
        expect(option("استشارة")).toBeChecked();
    });

    test("help and error are tied to the group, which has its name @PART-042", async () => {
        await showField(3, {help: "يحدد السعر", error: "اختر نوع الزيارة."});
        expect(group()).toHaveAccessibleDescription(expect.stringContaining("يحدد السعر"));
        expect(group()).toHaveAccessibleDescription(expect.stringContaining("اختر نوع الزيارة."));
        expect(group()).toHaveAttribute("aria-invalid", "true");
        expect(option("كشف")).not.toHaveAccessibleDescription(expect.stringContaining("اختر نوع الزيارة."));
    });
});
