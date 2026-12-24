import {useState} from "react";
import {Users} from "lucide-react";
import {Button} from "../../../../src/ui/button/Button.tsx";
import {Frame} from "../../../../src/ui/frame/Frame.tsx";
import {PageTop} from "../../../../src/ui/frame/PageTop.tsx";
import {Panel} from "../../../../src/ui/panel/Panel.tsx";
import type {ExampleTools} from "../Example.ts";

/** A panel whose buttons stand directly in its content: «سجّل الوصول» gives its place to «أدخله الآن», and that to words. */
export const PanelGoesScene = ({log}: ExampleTools) => {
    const [step, setStep] = useState(0);
    return (
        <Frame clinic={{name: "عيادة النور", letter: "ن"}} destinations={[{id: "patients", label: "المرضى", icon: Users, href: "?patients"}]} current="patients"
               onNavigate={log} person="سلمى">
            <PageTop title="مرضى اليوم"/>
            <Panel open subject="ali" title="علي حسن" onClose={() => log("closed")}>
                {step === 0 && <Button key="arrive" onPress={() => setStep(1)}>سجّل الوصول</Button>}
                {step === 1 && <Button key="enter" onPress={() => setStep(2)}>أدخله الآن</Button>}
                {step === 2 && <p>دخل 5:40 م</p>}
            </Panel>
        </Frame>
    );
};
