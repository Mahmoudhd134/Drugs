import type {ReactNode} from "react";
import {List} from "lucide-react";
import {Button} from "../../../../src/ui/button/Button.tsx";
import {Count} from "../../../../src/ui/count/Count.tsx";
import {CheckboxField} from "../../../../src/ui/field/CheckboxField.tsx";
import {ChoiceField} from "../../../../src/ui/field/ChoiceField.tsx";
import {SelectField} from "../../../../src/ui/field/SelectField.tsx";
import {SwitchField} from "../../../../src/ui/field/SwitchField.tsx";
import {TextField} from "../../../../src/ui/field/TextField.tsx";
import {BackButton} from "../../../../src/ui/frame/BackButton.tsx";
import {Frame} from "../../../../src/ui/frame/Frame.tsx";
import {PageTop} from "../../../../src/ui/frame/PageTop.tsx";
import {StateMark} from "../../../../src/ui/mark/StateMark.tsx";
import {Menu} from "../../../../src/ui/menu/Menu.tsx";
import {Panel} from "../../../../src/ui/panel/Panel.tsx";
import {ResultMessage} from "../../../../src/ui/result/ResultMessage.tsx";
import {Strip} from "../../../../src/ui/strip/Strip.tsx";
import {Strips} from "../../../../src/ui/strip/Strips.tsx";
import {Window} from "../../../../src/ui/window/Window.tsx";
import {useStage} from "./useStage.ts";

const TEXT = "دواء أ 500";
const nothing = () => {};

/** Every part that writes a text of the page's, with the same text. `data-takes` names what the text was given to. */
export const MixedText = () => {
    const [{text}] = useStage({text: TEXT});
    const parts: Record<string, ReactNode> = {
        "Button": <Button onPress={nothing}>{text}</Button>,
        "Button, its reason": <Button onPress={nothing} disabledReason={text}>احفظ</Button>,
        "StateMark": <StateMark tone="paid">{text}</StateMark>,
        "TextField, its label": <TextField label={text} value="" onChange={nothing}/>,
        "TextField, its help": <TextField label="الاسم" help={text} value="" onChange={nothing}/>,
        "TextField, its error": <TextField label="الاسم" error={text} value="" onChange={nothing}/>,
        "TextField, read only": <TextField label="الاسم" readOnly value={text} onChange={nothing}/>,
        "ChoiceField, an option": <ChoiceField label="النوع" options={[{value: 1, label: text}, {value: 2, label: "منى"}]} value={null} onChange={nothing}/>,
        "ChoiceField, a note": <ChoiceField label="النوع" options={[{value: 1, label: "كشف", note: text}, {value: 2, label: "إعادة"}]} value={null} onChange={nothing}/>,
        "SelectField, the chosen": <SelectField label="النوع" options={[{value: 1, label: text}, {value: 2, label: "منى"}]} value={1} onChange={nothing}/>,
        "SwitchField": <SwitchField label={text} on onChange={nothing}/>,
        "CheckboxField": <CheckboxField label={text} checked onChange={nothing}/>,
        "Menu, its label": <Menu label={text} items={[{id: "1", label: "منى", onPress: nothing}]}/>,
        "Strip": <Strip act={{label: "أكمل", onPress: nothing}}>{text}</Strip>,
        "Strip, its button": <Strip act={{label: text, onPress: nothing}}>حجز لم يكتمل</Strip>,
        "Strips": <Strips items={[{id: "1", text}]} rest={String} onOpenRest={nothing}/>,
        "ResultMessage": <ResultMessage result={{id: 1, kind: "done", text}} onClose={nothing}/>,
        "BackButton": <BackButton href="?" onNavigate={nothing}>{text}</BackButton>,
    };
    return (
        <div className="flex flex-col gap-4 p-4">
            {Object.entries(parts).map(([name, part]) => <div key={name} data-takes={name}>{part}</div>)}
            <div data-takes="Count"><Count>{TEXT}</Count></div>
            <div data-testid="phone" className="flex flex-col gap-4">
                <TextField kind="phone" label="الهاتف" value="01000000184" onChange={nothing}/>
                <TextField kind="phone" label="هاتف للقراءة" readOnly value="0100 000 0184" onChange={nothing}/>
            </div>
        </div>
    );
};

export const MixedWindow = () => {
    const [{text}] = useStage({text: TEXT});
    return <Window open title={text} onClose={nothing} leave={text} act={{label: text, onPress: nothing}}>منى</Window>;
};

export const MixedFrame = () => {
    const [{text, called}] = useStage({text: TEXT, called: false});
    return (
        <Frame clinic={{name: text, letter: "ن"}} destinations={[{id: "1", label: text, icon: List, href: "?"}]} onNavigate={nothing}
               person={text} onLock={nothing} onReport={nothing} bell={{count: 0, onPress: nothing}}
               call={{call: called ? {id: 1, number: 5, name: text, doctor: text} : null, act: {label: "أدخل علي", onPress: nothing}, onNoReply: nothing}}>
            <PageTop title={text} facts={text}/>
            <Panel open subject="1" title={text} onClose={nothing} returnTo={{label: text, onPress: nothing}}>منى</Panel>
        </Frame>
    );
};
