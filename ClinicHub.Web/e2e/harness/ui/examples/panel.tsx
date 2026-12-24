import {type ReactNode, useState} from "react";
import {Pencil} from "lucide-react";
import {Button} from "../../../../src/ui/button/Button.tsx";
import {TextField} from "../../../../src/ui/field/TextField.tsx";
import {Menu} from "../../../../src/ui/menu/Menu.tsx";
import {Panel} from "../../../../src/ui/panel/Panel.tsx";
import type {PanelProps} from "../../../../src/ui/panel/types.ts";
import {Window} from "../../../../src/ui/window/Window.tsx";
import type {Example, ExampleTools} from "../Example.ts";
import {InLanguage, type Say} from "../InLanguage.tsx";

/** The page's side of a panel. In a Frame, with the page narrowing beside it: the examples of the frame. */
const Opener = ({log, label, ...panel}: { log: ExampleTools["log"]; label: string } & Omit<PanelProps, "open" | "onClose" | "subject">) => {
    const [open, setOpen] = useState(false);
    return (
        <>
            <Button onPress={() => { setOpen(true); return "opened"; }}>{label}</Button>
            <Panel {...panel} subject={1} open={open} onClose={() => { log("close"); setOpen(false); }}/>
        </>
    );
};

const Booking = ({say}: { say: Say }) => {
    const [name, setName] = useState("");
    const [mobile, setMobile] = useState("");
    return (
        <div className="flex flex-col gap-6">
            <TextField label={say("الاسم", "Name")} value={name} onChange={setName}/>
            <TextField label={say("الموبايل", "Mobile")} kind="phone" value={mobile} onChange={setMobile}/>
        </div>
    );
};

const WithMore = ({say, log}: { say: Say; log: ExampleTools["log"] }) => {
    const [open, setOpen] = useState(false);
    return (
        <div className="flex flex-col items-start gap-4">
            <Menu items={[{id: "edit", label: say("غيّر الموعد", "Change the time"), icon: Pencil, opensWindow: true, onPress: () => setOpen(true)}]}/>
            <Window
                open={open}
                onClose={() => { log("close window"); setOpen(false); }}
                title={say("تغيير موعد علي حسن؟", "Change Ali Hassan's time?")}
                act={{label: say("غيّر الموعد إلى 7:00 م", "Change the time to 7:00 PM"), onPress: () => { log("change"); setOpen(false); }}}
            >
                {say("من 6:30 م إلى 7:00 م، اليوم.", "From 6:30 PM to 7:00 PM, today.")}
            </Window>
        </div>
    );
};

const inWords = (label: (say: Say) => string, panel: (say: Say, tools: ExampleTools) => Omit<PanelProps, "open" | "onClose" | "subject">): Example["show"] =>
    tools => <InLanguage>{(say): ReactNode => <Opener log={tools.log} label={label(say)} {...panel(say, tools)}/>}</InLanguage>;

export const examples: Example[] = [
    {
        title: "Without fields",
        show: inWords(say => say("افتح علي حسن", "Open Ali Hassan"), say => ({
            title: say("علي حسن", "Ali Hassan"),
            children: <p>{say("29 سنة · الموعد 6:30 م", "29 · booked for 6:30 PM")}</p>,
        })),
    },
    {
        title: "With fields",
        show: inWords(say => say("احجز لمريض جديد", "Book for a new patient"), (say, {log, answer}) => ({
            title: say("حجز جديد", "New booking"), hasFields: true, children: <Booking say={say}/>,
            buttons: <Button kind="main" onPress={() => { log("book"); return answer(); }}>{say("احجز الموعد", "Book the time")}</Button>,
        })),
    },
    {
        title: "Caller, with a way back",
        show: inWords(say => say("رد على كريم", "Answer Karim"), (say, {log}) => ({
            title: say("كريم فؤاد", "Karim Fouad"), caller: true,
            children: <p>{say("على الهاتف الآن.", "On the phone now.")}</p>,
            returnTo: {label: say("ارجع إلى نعمة", "Back to Neama"), onPress: () => log("return")},
            buttons: <Button kind="main" onPress={() => log("book")}>{say("احجز لكريم", "Book for Karim")}</Button>,
        })),
    },
    {
        title: "Menu and window over it",
        show: inWords(say => say("افتح هدى سالم", "Open Hoda Salem"), (say, {log}) => ({title: say("هدى سالم", "Hoda Salem"), children: <WithMore say={say} log={log}/>})),
    },
    {
        title: "Long text",
        show: inWords(say => say("افتح عبد الرحمن", "Open Abdelrahman"), (say, {log}) => ({
            title: say("عبد الرحمن محمد عبد العزيز إبراهيم السيد", "Abdelrahman Mohamed Abdelaziz Ibrahim Elsayed"),
            children: (
                <ul className="flex flex-col gap-4">
                    {Array.from({length: 30}, (_, index) => <li key={index}>{say(`زيارة ${index + 1}: كشف ومتابعة بعد أسبوعين`, `Visit ${index + 1}: seen, again after two weeks`)}</li>)}
                </ul>
            ),
            buttons: <Button kind="main" onPress={() => log("book")}>{say("احجز المتابعة لعبد الرحمن محمد", "Book the follow-up for Abdelrahman Mohamed")}</Button>,
        })),
    },
];
