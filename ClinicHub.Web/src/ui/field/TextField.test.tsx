import {screen} from "@testing-library/react";
import type {UserEvent} from "@testing-library/user-event";
import {describe, expect, test, vi} from "vitest";
import {Held} from "../testHeld.tsx";
import {show} from "../../test/testUi.tsx";
import {NumberField} from "./NumberField.tsx";
import {TextField} from "./TextField.tsx";
import type {TextFieldProps} from "./types.ts";

const LABEL = "رقم التليفون";
const showField = async (kind: TextFieldProps["kind"], label = LABEL) => {
    const onChange = vi.fn();
    const shown = await show(<Held start="">{(value, set) => (
        <TextField label={label} kind={kind} value={value} onChange={next => {
            onChange(next);
            set(next);
        }}/>
    )}</Held>);
    return {...shown, onChange, field: screen.getByLabelText<HTMLInputElement>(label)};
};
const enter = {
    typed: (user: UserEvent, field: HTMLElement, text: string) => user.type(field, text),
    pasted: async (user: UserEvent, field: HTMLElement, text: string) => {
        await user.click(field);
        await user.paste(text);
    },
};

describe("TextField @area:ux", () => {
    describe.each(["typed", "pasted"] as const)("a phone number, %s", how => {
        test.each([
            ["٠١٠٠ ٠٠٠ ٠١٨٤", "01000000184"],
            ["0100-000-0184", "01000000184"],
            ["+20 100 000 0184", "+201000000184"],
            ["+٢٠ ١٠٠ ٠٠٠ ٠١٨٤", "+201000000184"],
            ["0100+000 (0184)", "01000000184"],
        ])("«%s»: the page gets only digits and a leading + @PART-048", async (text, cleaned) => {
            const {user, field, onChange} = await showField("phone");
            await enter[how](user, field, text);
            expect(onChange).toHaveBeenLastCalledWith(cleaned);
            for (const [value] of onChange.mock.calls) expect(value).toMatch(/^\+?[0-9]*$/);
            expect(field).toHaveValue(cleaned);
        });
    });

    test("a phone field brings the phone keyboard and reads left to right @PART-048", async () => {
        const {field} = await showField("phone");
        expect(field).toHaveAttribute("type", "tel");
        expect(field.closest("[dir]")).toHaveAttribute("dir", "ltr");
    });

    test.each(["1234", "١٢٣٤"])("a PIN typed as %s: hidden, by the number keyboard, taken as 1234 @PART-038", async digits => {
        const {user, field, onChange} = await showField("pin", "الرقم السري");
        expect(field).toHaveAttribute("type", "password");
        expect(field).toHaveAttribute("inputmode", "numeric");
        await user.type(field, digits);
        expect(onChange).toHaveBeenLastCalledWith("1234");
        expect(field).toHaveValue("1234");
    });

    describe.each(["typed", "pasted"] as const)("a field with a longest length, %s", how => {
        test.each([
            ["phone", 11, "0100 000 0184", "01000000184"],
            ["phone", 11, "(0100)-000-0184", "01000000184"],
            ["phone", 11, "٠١٠٠ ٠٠٠ ٠١٨٤", "01000000184"],
            ["phone", 11, "0100 000 0184 55", "01000000184"],
            ["pin", 4, "1 2 3 4", "1234"],
            ["pin", 4, "١٢-٣٤", "1234"],
            ["pin", 4, "12 34 56", "1234"],
        ] as const)("%s, at most %d, «%s»: a space or a sign takes no digit's place, and none past the length is taken @PART-261", async (kind, most, text, kept) => {
            const onChange = vi.fn();
            const {user} = await show(<Held start="">{(value, set) => (
                <TextField label={LABEL} kind={kind} maxLength={most} value={value} onChange={next => {
                    onChange(next);
                    set(next);
                }}/>
            )}</Held>);
            const field = screen.getByLabelText<HTMLInputElement>(LABEL);
            await enter[how](user, field, text);
            expect(onChange).toHaveBeenLastCalledWith(kept);
            for (const [value] of onChange.mock.calls) expect((value as string).length).toBeLessThanOrEqual(most);
            expect(field).toHaveValue(kept);
        });
    });

    test("drawn again with an error: the text, the focus and the cursor stay @PART-067", async () => {
        const drawn = (error?: string) => <Held start="">{(value, set) => <TextField label="الاسم" error={error} value={value} onChange={set}/>}</Held>;
        const {user, again} = await show(drawn());
        const field = screen.getByLabelText<HTMLInputElement>("الاسم");
        await user.type(field, "علي حسن");
        field.setSelectionRange(3, 3);
        again(drawn("اكتب الاسم الثلاثي."));
        expect(screen.getByText("اكتب الاسم الثلاثي.")).toBeVisible();
        expect(screen.getByLabelText("الاسم")).toBe(field);
        expect(field).toHaveFocus();
        expect(field).toHaveValue("علي حسن");
        expect(field.selectionStart).toBe(3);
        await user.keyboard("!");
        expect(field).toHaveValue("علي! حسن");
    });

    test("a number half typed stays when an error comes @PART-067", async () => {
        const drawn = (error?: string) => <Held<number | null> start={null}>{(value, set) => <NumberField label="السن" error={error} value={value} onChange={set}/>}</Held>;
        const {user, again} = await show(drawn());
        const field = screen.getByLabelText("السن");
        await user.type(field, "12");
        again(drawn("السن أكبر من المعتاد."));
        expect(screen.getByLabelText("السن")).toBe(field);
        expect(field).toHaveFocus();
        await user.keyboard("0");
        expect(field).toHaveValue("120");
    });
});
