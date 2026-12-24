import {act, screen, waitFor, within} from "@testing-library/react";
import {describe, expect, test, vi} from "vitest";
import {Held} from "../testHeld.tsx";
import {holdKey, markedOption, show} from "../../test/testUi.tsx";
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

    test.each(["Enter", "Space"] as const)("%s held on its button opens the list and chooses nothing; held on an option it chooses it once and the list stays closed @PART-245", async key => {
        const onChange = vi.fn();
        const {user} = await show(<Held<string | null> start={null}>{(value, set) => (
            <SelectField label="يوم الراحة" options={OPTIONS} value={value} onChange={next => {
                onChange(next);
                set(next);
            }}/>
        )}</Held>);
        // Long enough for the list to come or to go between two repeats
        const settle = () => act(async () => void await new Promise(done => setTimeout(done, 50)));
        await user.tab();
        expect(button()).toHaveFocus();
        await holdKey(user, key, settle);
        expect(screen.getByRole("listbox")).toBeInTheDocument();
        await waitFor(() => expect(markedOption()).not.toBeNull());
        expect(onChange).not.toHaveBeenCalled();
        await user.keyboard("{End}");
        await expectMarked("السبت");
        await holdKey(user, key, settle);
        await expectClosed();
        expect(onChange.mock.calls).toEqual([["السبت"]]);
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
