import {screen, waitFor, within} from "@testing-library/react";
import {describe, expect, test, vi} from "vitest";
import {Held} from "../testHeld.tsx";
import {markedOption, show} from "../../test/testUi.tsx";
import {SelectField} from "./SelectField.tsx";

const NAMES = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
const OPTIONS = NAMES.map(name => ({value: name, label: name}));
const button = () => screen.getByRole("combobox", {name: "يوم الراحة"});

const openField = async (start: string | null = null) => {
    const onChange = vi.fn();
    const shown = await show(<Held<string | null> start={start}>{(value, set) => (
        <SelectField label="يوم الراحة" options={OPTIONS} value={value} onChange={next => {
            onChange(next);
            set(next);
        }}/>
    )}</Held>);
    const {user} = shown;
    await user.tab();
    expect(button()).toHaveFocus();
    await user.keyboard("{Enter}");
    await screen.findByRole("listbox");
    await waitFor(() => expect(markedOption()).not.toBeNull());
    return {...shown, onChange};
};
const expectMarked = (name: string) => waitFor(() => expect(markedOption()).toBe(name));
const expectClosed = async () => {
    await waitFor(() => expect(screen.queryByRole("listbox")).not.toBeInTheDocument());
    await waitFor(() => expect(button()).toHaveFocus());
};

describe("SelectField @area:ux", () => {
    test("a button opens the list of all options @PART-052", async () => {
        const onChange = vi.fn();
        const {user} = await show(<SelectField label="يوم الراحة" options={OPTIONS} value={null} onChange={onChange}/>);
        expect(button()).toHaveAttribute("aria-expanded", "false");
        expect(button()).toHaveTextContent("اختر");
        await user.click(button());
        const list = await screen.findByRole("listbox");
        expect(within(list).getAllByRole("option").map(option => option.textContent)).toEqual(NAMES);
        expect(within(list).queryAllByRole("option", {selected: true})).toEqual([]);
        expect(onChange).not.toHaveBeenCalled();
    });

    test("arrows, Home and End move, Enter takes @PART-052", async () => {
        const {user, onChange} = await openField();
        await user.keyboard("{End}");
        await expectMarked("السبت");
        await user.keyboard("{Home}");
        await expectMarked("الأحد");
        await user.keyboard("{ArrowDown}");
        await expectMarked("الاثنين");
        await user.keyboard("{ArrowDown}");
        await expectMarked("الثلاثاء");
        await user.keyboard("{ArrowUp}");
        await expectMarked("الاثنين");
        expect(onChange).not.toHaveBeenCalled();
        await user.keyboard("{Enter}");
        await expectClosed();
        expect(onChange.mock.calls).toEqual([["الاثنين"]]);
        expect(button()).toHaveTextContent("الاثنين");
    });

    test("typing finds an option @PART-052", async () => {
        const {user, onChange} = await openField();
        await user.keyboard("الخ");
        await expectMarked("الخميس");
        await user.keyboard("{Enter}");
        await expectClosed();
        expect(onChange.mock.calls).toEqual([["الخميس"]]);
    });

    test("Esc closes it without a change and gives the focus back @PART-052", async () => {
        const {user, onChange} = await openField("الخميس");
        await expectMarked("الخميس");
        await user.keyboard("{ArrowDown}");
        await expectMarked("الجمعة");
        await user.keyboard("{Escape}");
        await expectClosed();
        expect(onChange).not.toHaveBeenCalled();
        expect(button()).toHaveTextContent("الخميس");
    });
});
