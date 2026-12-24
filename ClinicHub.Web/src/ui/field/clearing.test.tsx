import type {ReactNode} from "react";
import {screen, waitFor} from "@testing-library/react";
import {describe, expect, test, vi} from "vitest";
import {Held} from "../testHeld.tsx";
import {said, show, tabInto} from "../testUi.tsx";
import {ChoiceField} from "./ChoiceField.tsx";
import {SelectField} from "./SelectField.tsx";

const OPTIONS = [{value: "cairo", label: "القاهرة"}, {value: "giza", label: "الجيزة"}];
type Page = { onChange: (value: string) => void; onClear?: () => void };
const FIELDS: [kind: string, role: string, field: (value: string | null, page: Page) => ReactNode][] = [
    ["choices", "radiogroup", (value, page) => <ChoiceField label="المحافظة" options={OPTIONS} value={value} {...page}/>],
    ["a list", "combobox", (value, page) => <SelectField label="المحافظة" options={OPTIONS} value={value} {...page}/>],
];
const clear = () => screen.queryByRole("button", {name: said("امسح: المحافظة")});

describe("Emptying a choice @area:ux", () => {
    test.each(FIELDS.flatMap(([kind, role, field]) => (["mouse", "keyboard"] as const).map(way => ({kind, role, field, way}))))(
        "$kind by $way: the page is told once, and the focus goes to the choice @PART-184", async ({role, field, way}) => {
            const onClear = vi.fn();
            const onChange = vi.fn();
            const {user} = await show(<Held<string | null> start="giza">{(value, set) => field(value, {onChange, onClear: () => {
                onClear();
                set(null);
            }})}</Held>);
            if (way === "mouse") await user.click(clear()!);
            else {
                await tabInto(user, clear()!);
                await user.keyboard("{Enter}");
            }
            expect(onClear).toHaveBeenCalledTimes(1);
            expect(onChange).not.toHaveBeenCalled();
            await waitFor(() => expect(screen.getByRole(role, {name: "المحافظة"})).toContainElement(document.activeElement as HTMLElement));
            expect(screen.queryAllByRole("radio", {checked: true})).toEqual([]);
        });

    test.each(FIELDS)("%s: with nothing chosen there is nothing to empty, and without `onClear` no such way @PART-184", async (_kind, _role, field) => {
        const {again} = await show(field(null, {onChange: vi.fn(), onClear: vi.fn()}));
        expect(clear()?.closest(".invisible") ?? null, "kept in its place, unseen").toBe(clear()?.parentElement ?? null);
        again(field("giza", {onChange: vi.fn()}));
        expect(clear()).not.toBeInTheDocument();
    });
});
