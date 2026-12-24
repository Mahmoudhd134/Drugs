import {fireEvent, screen, within} from "@testing-library/react";
import {describe, expect, test, vi} from "vitest";
import type {LanguageCode} from "../../i18n/languages.ts";
import {Held} from "../testHeld.tsx";
import {plain, show} from "../../test/testUi.tsx";
import {MoneyField} from "./MoneyField.tsx";
import {NumberField} from "./NumberField.tsx";

const LABEL = "القيمة";
const showField = async (Field: typeof NumberField | typeof MoneyField, start: number | null = null, {lang, ...props}: { lang?: LanguageCode; unit?: string; min?: number; max?: number; decimals?: number } = {}) => {
    const onChange = vi.fn();
    const shown = await show(<Held start={start}>{(value, set) => (
        <Field label={LABEL} value={value} onChange={next => {
            onChange(next);
            set(next);
        }} {...props}/>
    )}</Held>, {lang});
    return {...shown, onChange, field: screen.getByLabelText<HTMLInputElement>(LABEL)};
};

describe.each([["NumberField", NumberField], ["MoneyField", MoneyField]] as const)("%s @area:ux", (_name, Field) => {
    test("the number keyboard, no up and down arrows, and neither the wheel nor the arrow keys change the value @PART-046", async () => {
        const {user, container, field, onChange} = await showField(Field, 350);
        expect(field.getAttribute("inputmode")).toMatch(/^(?:numeric|decimal)$/);
        expect(field).not.toHaveAttribute("type", "number");
        expect(within(container).queryByRole("button")).not.toBeInTheDocument();
        await user.click(field);
        await user.keyboard("{ArrowUp}{ArrowUp}{ArrowDown}{PageUp}{Shift>}{ArrowUp}{/Shift}");
        fireEvent.wheel(field, {deltaY: -100});
        fireEvent.wheel(field, {deltaY: 100, ctrlKey: true});
        expect(field).toHaveValue("350");
        await user.tab();
        expect(field).toHaveValue("350");
        expect(onChange.mock.calls.filter(([value]) => value !== 350)).toEqual([]);
    });
});

describe("NumberField @area:ux", () => {
    test.each([
        ["٣٥٠", 350, "350"], ["350", 350, "350"], [" 3 5 0 ", 350, "350"], ["0", 0, "0"],
        ["1200", 1200, "1,200"], ["١٢٠٠", 1200, "1,200"], ["1234567", 1234567, "1,234,567"],
    ])("«%s» typed is %d, and shows %s after leaving @PART-047", async (typed, value, text) => {
        const {user, field, onChange} = await showField(NumberField);
        await user.type(field, typed);
        await user.tab();
        expect(onChange).toHaveBeenLastCalledWith(value);
        expect(plain(field.value)).toBe(text);
    });

    test.each([
        ["12.5", {}, 12], ["12.5", {decimals: 1}, 12.5], ["-5", {}, 5], ["-5", {min: -10}, -5], ["150", {min: 0, max: 120}, 150],
    ])("«%s» in a field of %j is %d @PART-047", async (typed, props, value) => {
        const {user, field, onChange} = await showField(NumberField, null, props);
        await user.type(field, typed);
        await user.tab();
        expect(onChange).toHaveBeenLastCalledWith(value);
    });

    test("emptied, it is no value and not 0 @PART-047", async () => {
        const {user, field, onChange} = await showField(NumberField, 350);
        await user.clear(field);
        await user.tab();
        expect(onChange).toHaveBeenLastCalledWith(null);
        expect(field).toHaveValue("");
    });
});

describe("MoneyField @area:ux", () => {
    test.each([["ar", "ج", "جنيه"], ["en", "EGP", "Egyptian pounds"]] as const)("%s: %s stands beside it, is read as %s, and can't be typed over @PART-060", async (lang, unit, read) => {
        const {user, field, onChange} = await showField(MoneyField, 300, {lang});
        expect(screen.getAllByText(unit)[0]).toBeVisible();
        expect(field).toHaveAccessibleDescription(expect.stringContaining(read));
        await user.type(field, unit);
        await user.tab();
        expect(field).toHaveValue("300");
        expect(screen.getAllByText(unit)[0]).toBeVisible();
        expect(onChange.mock.calls.filter(([value]) => value !== 300)).toEqual([]);
    });

    test("a number's own unit is beside it and read with it @PART-060", async () => {
        const {field} = await showField(NumberField, 5, {unit: "سنة"});
        expect(screen.getAllByText("سنة")[0]).toBeVisible();
        expect(field).toHaveValue("5");
        expect(field).toHaveAccessibleDescription(expect.stringContaining("سنة"));
    });

    test.each([["0", 0], ["1,200", 1200], ["١٢٠٠", 1200]])("«%s» is %d pounds @PART-061", async (typed, value) => {
        const {user, field, onChange} = await showField(MoneyField);
        await user.type(field, typed);
        await user.tab();
        expect(onChange).toHaveBeenLastCalledWith(value);
        expect(field).toHaveAccessibleDescription(expect.stringContaining("جنيه"));
    });
});
