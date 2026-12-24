import type {ReactNode} from "react";
import {screen} from "@testing-library/react";
import {describe, expect, test, vi} from "vitest";
import {Button} from "../button/Button.tsx";
import {Held} from "../testHeld.tsx";
import {aDay, expectIcon, expectInOrder, isAway, plain, show} from "../../test/testUi.tsx";
import {CheckboxField} from "./CheckboxField.tsx";
import {ChoiceField} from "./ChoiceField.tsx";
import {DateField} from "./DateField.tsx";
import {MoneyField} from "./MoneyField.tsx";
import {NumberField} from "./NumberField.tsx";
import {SearchField} from "./SearchField.tsx";
import {SelectField} from "./SelectField.tsx";
import {SwitchField} from "./SwitchField.tsx";
import {TextField} from "./TextField.tsx";
import type {Day, FieldProps} from "./types.ts";

// What every kind of field does alike; what only one kind does is in its own file

type Common = Omit<FieldProps, "label">;
type Kind = { role: string; field: (common: Common) => ReactNode };

const LABEL = "خانة التجربة";
const OPTIONS = [{value: "first", label: "كشف"}, {value: "again", label: "إعادة"}];
const nothing = () => undefined;

const KINDS: Record<string, Kind> = {
    text: {role: "textbox", field: common => <Held start="">{(value, set) => <TextField label={LABEL} value={value} onChange={set} {...common}/>}</Held>},
    phone: {role: "textbox", field: common => <Held start="">{(value, set) => <TextField label={LABEL} kind="phone" value={value} onChange={set} {...common}/>}</Held>},
    "long text": {role: "textbox", field: common => <Held start="">{(value, set) => <TextField label={LABEL} long value={value} onChange={set} {...common}/>}</Held>},
    number: {role: "textbox", field: common => <Held<number | null> start={null}>{(value, set) => <NumberField label={LABEL} value={value} onChange={set} {...common}/>}</Held>},
    money: {role: "textbox", field: common => <Held<number | null> start={null}>{(value, set) => <MoneyField label={LABEL} value={value} onChange={set} {...common}/>}</Held>},
    choice: {role: "radiogroup", field: common => <Held<string | null> start={null}>{(value, set) => <ChoiceField label={LABEL} options={OPTIONS} value={value} onChange={set} {...common}/>}</Held>},
    select: {role: "combobox", field: common => <Held<string | null> start={null}>{(value, set) => <SelectField label={LABEL} options={OPTIONS} value={value} onChange={set} {...common}/>}</Held>},
    search: {
        role: "combobox",
        field: common => <Held start="">{(text, set) => (
            <SearchField label={LABEL} text={text} onTextChange={set} results={["علي حسن"]} keyOf={name => name} nameOf={name => name} show={name => name} onChoose={nothing} {...common}/>
        )}</Held>,
    },
    date: {role: "group", field: common => <Held<Day | null> start={null}>{(value, set) => <DateField label={LABEL} today={aDay("2026-12-22")} value={value} onChange={set} {...common}/>}</Held>},
    "date with near days": {
        role: "radiogroup",
        field: common => <Held<Day | null> start={null}>{(value, set) => <DateField label={LABEL} today={aDay("2026-12-22")} near={[aDay("2026-12-22")]} value={value} onChange={set} {...common}/>}</Held>,
    },
    switch: {role: "switch", field: common => <Held start={false}>{(on, set) => <SwitchField label={LABEL} on={on} onChange={set} {...common}/>}</Held>},
    checkbox: {role: "checkbox", field: common => <Held start={false}>{(checked, set) => <CheckboxField label={LABEL} checked={checked} onChange={set} {...common}/>}</Held>},
};
const BESIDE = ["switch", "checkbox"];
const all = Object.entries(KINDS);
const withFieldProps = all.filter(([kind]) => !BESIDE.includes(kind));

const theField = (role: string) => screen.findByRole(role, {name: LABEL});

describe("every kind of field @area:ux", () => {
    test.each(all)("%s: named by its label, which comes first @PART-040", async (kind, {role, field}) => {
        await show(field({}));
        const control = await theField(role);
        const label = screen.getAllByText(LABEL)[0];
        if (!BESIDE.includes(kind)) expectInOrder(label, control.querySelector("input, button, [role=radio], [role=spinbutton]") ?? control);
    });

    // A group (choice, date) is several controls: its label only names it
    test.each(all.filter(([, {role}]) => !["radiogroup", "group"].includes(role)))("%s: a press on the label puts the focus in it @PART-040", async (_kind, {role, field}) => {
        const {user} = await show(field({}));
        const control = await theField(role);
        await user.click(screen.getAllByText(LABEL)[0]);
        expect(control).toContainElement(document.activeElement as HTMLElement);
    });

    test.each(all)("%s: help and error both show and are tied to it, and it is marked wrong @PART-041", async (_kind, {role, field}) => {
        await show(field({help: "كما في البطاقة", error: "اكتب القيمة أولًا."}));
        const control = await theField(role);
        expect(screen.getByText("كما في البطاقة")).toBeVisible();
        expect(screen.getByText("اكتب القيمة أولًا.")).toBeVisible();
        expectIcon(screen.getByText("اكتب القيمة أولًا."));
        expect(control).toHaveAccessibleDescription(expect.stringContaining("كما في البطاقة"));
        expect(control).toHaveAccessibleDescription(expect.stringContaining("اكتب القيمة أولًا."));
        expect(control.closest(`[aria-invalid="true"]`) ?? control.querySelector(`[aria-invalid="true"]`)).not.toBeNull();
    });

    test.each(all)("%s: without an error it isn't marked wrong @PART-041", async (_kind, {role, field}) => {
        await show(field({}));
        const control = await theField(role);
        expect(control.closest(`[aria-invalid="true"]`) ?? control.querySelector(`[aria-invalid="true"]`)).toBeNull();
    });

    test.each(withFieldProps)("%s: only an optional one says so @PART-043", async (_kind, {role, field}) => {
        const {again, container} = await show(field({optional: true}));
        await screen.findByRole(role, {name: name => plain(name).startsWith(LABEL)});
        expect(container).toHaveTextContent(/^خانة التجربة ?\(اختياري\)/);
        again(field({}));
        await theField(role);
        expect(container).not.toHaveTextContent("(اختياري)");
        expect(container).not.toHaveTextContent("*");
    });

    test("in English it says (optional) @PART-043", async () => {
        const {container} = await show(<TextField label="Notes" optional value="" onChange={nothing}/>, {lang: "en"});
        expect(container).toHaveTextContent(/^Notes ?\(optional\)/);
    });
});

const LEAVING: [kind: string, keys: string][] = [
    ["text", "علي"], ["phone", "0100"], ["long text", "علي"], ["number", "350"], ["money", "350"], ["choice", "{ArrowDown}{ArrowDown}"],
    ["select", "{Enter}{ArrowDown}{Enter}"], ["search", "علي{ArrowDown}"], ["date", "24{Tab}12"],
];

describe("leaving a field @area:ux", () => {
    test.each(LEAVING)("%s: the page is told once, and not while it is used @PART-044", async (kind, keys) => {
        const onLeave = vi.fn();
        const {role, field} = KINDS[kind];
        const {user} = await show(<>{field({onLeave})}<Button onPress={nothing}>احفظ</Button></>);
        await theField(role);
        await user.tab();
        await user.keyboard(keys);
        expect(onLeave).not.toHaveBeenCalled();
        await user.click(screen.getByText("احفظ"));
        await vi.waitFor(() => expect(onLeave).toHaveBeenCalledTimes(1));
    });
});

const shared = {label: LABEL, readOnly: true, onChange: nothing};
const search = {results: [], keyOf: String, nameOf: String, show: String, onChoose: nothing, onTextChange: nothing};
const READ_ONLY: [kind: string, filled: ReactNode, text: string, empty: ReactNode][] = [
    ["text", <TextField {...shared} value="علي حسن"/>, "علي حسن", <TextField {...shared} value=""/>],
    ["phone", <TextField {...shared} kind="phone" value="01000000184"/>, "01000000184", <TextField {...shared} kind="phone" value=""/>],
    ["number", <NumberField {...shared} value={1200}/>, "1,200", <NumberField {...shared} value={null}/>],
    ["number 0", <NumberField {...shared} value={0}/>, "0", <NumberField {...shared} value={null}/>],
    ["money", <MoneyField {...shared} value={1200}/>, "1,200 ج", <MoneyField {...shared} value={null}/>],
    ["choice", <ChoiceField {...shared} options={OPTIONS} value="again"/>, "إعادة", <ChoiceField {...shared} options={OPTIONS} value={null}/>],
    ["select", <SelectField {...shared} options={OPTIONS} value="again"/>, "إعادة", <SelectField {...shared} options={OPTIONS} value={null}/>],
    ["date", <DateField {...shared} today={aDay("2026-12-22")} value={aDay("2026-12-24")}/>, "24 ديسمبر", <DateField {...shared} today={aDay("2026-12-22")} value={null}/>],
    ["search", <SearchField label={LABEL} readOnly {...search} text="علي حسن"/>, "علي حسن", <SearchField label={LABEL} readOnly {...search} text=""/>],
];

describe("a read-only field @area:ux", () => {
    test.each(READ_ONLY)("%s: its value is text with its label, «—» for none, and no field @PART-045", async (_kind, filled, text, empty) => {
        const {again, container} = await show(filled);
        const expectNoField = () => expect(container.querySelector("input, textarea, select, button, [contenteditable], [tabindex], [role=radio], [role=combobox], [role=spinbutton]")).toBeNull();
        expect(isAway(LABEL)).toBe(false);
        expect(screen.getByText(LABEL)).toBeVisible();
        // a unit may stand in an element of its own
        expect(plain(container.textContent).replace(/ /g, "")).toContain(text.replace(/ /g, ""));
        expect(container).not.toHaveTextContent("—");
        expectNoField();
        again(empty);
        expect(screen.getByText(LABEL)).toBeVisible();
        expect(container).toHaveTextContent("—");
        expectNoField();
    });
});
