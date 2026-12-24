import {useState} from "react";
import {Users} from "lucide-react";
import {Button} from "../../../../src/ui/button/Button.tsx";
import {focusFirstWrong} from "../../../../src/ui/field/focusFirstWrong.ts";
import {TextField} from "../../../../src/ui/field/TextField.tsx";
import {Frame} from "../../../../src/ui/frame/Frame.tsx";
import {PageTop} from "../../../../src/ui/frame/PageTop.tsx";
import {Panel} from "../../../../src/ui/panel/Panel.tsx";
import type {ExampleTools} from "../Example.ts";

/** A long form in a panel, whose act finds the third and the twelfth field wrong. */
export const WrongFieldsScene = ({log}: ExampleTools) => {
    const [isChecked, setChecked] = useState(false);
    const [texts, setTexts] = useState<Record<number, string>>({});
    const save = () => {
        log("checked");
        setChecked(true);
        focusFirstWrong();
        return "notDone" as const;
    };
    return (
        <Frame clinic={{name: "عيادة النور", letter: "ن"}} destinations={[{id: "patients", label: "المرضى", icon: Users, href: "?patients"}]} current="patients"
               onNavigate={log} person="سلمى" onLock={() => log("lock")} onReport={() => log("report")}>
            <PageTop title="المرضى"/>
            <Panel open subject="new" title="مريض جديد" hasFields onClose={() => log("closed")} buttons={<Button kind="main" onPress={save}>احفظ المريض</Button>}>
                {Array.from({length: 14}, (_, index) => index + 1).map(number => (
                    <TextField key={number} label={`سؤال ${number}`} value={texts[number] ?? ""} onChange={text => setTexts({...texts, [number]: text})}
                               error={isChecked && [3, 12].includes(number) ? `راجع سؤال ${number}.` : undefined}/>
                ))}
            </Panel>
        </Frame>
    );
};
