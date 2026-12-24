import {type ReactNode, useState} from "react";
import {Users} from "lucide-react";
import {Button} from "../../../../src/ui/button/Button.tsx";
import {Frame} from "../../../../src/ui/frame/Frame.tsx";
import {PageTop} from "../../../../src/ui/frame/PageTop.tsx";
import {Panel} from "../../../../src/ui/panel/Panel.tsx";
import type {ExampleTools} from "../Example.ts";

/** A panel whose pressed buttons go: each gives its place to the next of `labels`, the last one to `after`. */
export const PanelGoesScene = ({log}: ExampleTools) => {
    const [steps, setSteps] = useState<Record<string, number>>({});
    const going = (place: string, labels: string[], after: ReactNode = null) => {
        const step = steps[place] ?? 0;
        return step < labels.length ? <Button key={labels[step]} onPress={() => setSteps({...steps, [place]: step + 1})}>{labels[step]}</Button> : after;
    };
    return (
        <Frame clinic={{name: "عيادة النور", letter: "ن"}} destinations={[{id: "patients", label: "المرضى", icon: Users, href: "?patients"}]} current="patients"
               onNavigate={log} person="سلمى">
            <PageTop title="مرضى اليوم"/>
            <Panel open subject="ali" title="علي حسن" onClose={() => log("closed")} buttons={going("buttons", ["حضّر الملف", "سلّم الملف"])}>
                {going("content", ["سجّل الوصول", "أدخله الآن"], <p>دخل 5:40 م</p>)}
                <section aria-label="الموبايل">{going("section", ["اتصل به"])}</section>
            </Panel>
        </Frame>
    );
};
