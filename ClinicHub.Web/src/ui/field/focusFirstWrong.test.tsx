import {type ReactNode, useState} from "react";
import {screen, waitFor} from "@testing-library/react";
import {describe, expect, test} from "vitest";
import {Button} from "../button/Button.tsx";
import {Panel} from "../panel/Panel.tsx";
import {show} from "../../test/testUi.tsx";
import type {Press} from "../types.ts";
import {Window} from "../window/Window.tsx";
import {focusFirstWrong} from "./focusFirstWrong.ts";
import {NumberField} from "./NumberField.tsx";
import {TextField} from "./TextField.tsx";

const nothing = () => undefined;
const PLACES: [place: string, drawn: (fields: ReactNode, onPress: Press) => ReactNode][] = [
    ["the page", (fields, onPress) => <main>{fields}<Button onPress={onPress}>احفظ</Button></main>],
    ["a panel", (fields, onPress) => (
        <><main><TextField label="خلفها" value="" onChange={nothing} error="ناقص."/></main><Panel open subject="1" onClose={nothing} title="مريض جديد" hasFields buttons={<Button onPress={onPress}>احفظ</Button>}>{fields}</Panel></>
    )],
    ["a window", (fields, onPress) => (
        <><main><TextField label="خلفها" value="" onChange={nothing} error="ناقص."/></main><Window open onClose={nothing} title="مريض جديد" act={{label: "احفظ", onPress}}>{fields}</Window></>
    )],
];

const Form = ({wrong, drawn}: { wrong: string[]; drawn: (typeof PLACES)[number][1] }) => {
    const [errors, setErrors] = useState<string[]>([]);
    const error = (label: string) => errors.includes(label) ? "راجع هذه الخانة." : undefined;
    return drawn(<>
        <TextField label="الاسم" value="علي" onChange={nothing} error={error("الاسم")}/>
        <NumberField label="السن" value={null} onChange={nothing} error={error("السن")}/>
        <TextField label="العنوان" value="" onChange={nothing} error={error("العنوان")}/>
    </>, () => {
        setErrors(wrong);
        focusFirstWrong();
        return "notDone";
    });
};

describe("The first wrong field @area:ux", () => {
    test.each(PLACES)("in %s: the act's press puts the focus in it, in the order of the page @PART-190", async (_place, drawn) => {
        const {user} = await show(<Form wrong={["العنوان", "السن"]} drawn={drawn}/>);
        await user.click(await screen.findByRole("button", {name: "احفظ"}));
        await waitFor(() => expect(screen.getByRole("textbox", {name: "السن"})).toHaveFocus());
    });

    test("with none wrong the focus stays on the button @PART-190", async () => {
        const {user} = await show(<Form wrong={[]} drawn={PLACES[0][1]}/>);
        const save = screen.getByRole("button", {name: "احفظ"});
        await user.click(save);
        await new Promise(done => setTimeout(done, 100));
        expect(save).toHaveFocus();
    });
});
