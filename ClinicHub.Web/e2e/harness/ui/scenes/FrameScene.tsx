import {useState} from "react";
import {CalendarDays, ChartColumn, FileText, List, Settings2, Users} from "lucide-react";
import {Button} from "../../../../src/ui/button/Button.tsx";
import {SearchField} from "../../../../src/ui/field/SearchField.tsx";
import {TextField} from "../../../../src/ui/field/TextField.tsx";
import {BarSearch} from "../../../../src/ui/frame/BarSearch.tsx";
import {Frame} from "../../../../src/ui/frame/Frame.tsx";
import {PageTop} from "../../../../src/ui/frame/PageTop.tsx";
import {Menu} from "../../../../src/ui/menu/Menu.tsx";
import {Panel} from "../../../../src/ui/panel/Panel.tsx";
import type {ExampleTools} from "../Example.ts";
import {LONG_PERSON, PEOPLE} from "./people.ts";
import {useStage} from "./useStage.ts";

const DESTINATIONS = [["today", "اليوم", List], ["patients", "المرضى", Users], ["setup", "إعداد العيادة", Settings2],
    ["bookings", "الحجوزات القادمة", CalendarDays], ["reports", "التقارير", ChartColumn], ["papers", "الأوراق", FileText]] as const;

export type FrameStage = {
    clinic: string; logo?: string; destinations: number; waiting: number; offline: boolean;
    /** The doctor calls: nobody, a person, or one with a name of 60 letters; or nobody answered yet whether he does. */
    call: "" | "person" | "long" | "loading";
    /** The open panel: none, a long one with fields, or one to read. */
    panel: "" | "fields" | "read";
    /** Whose panel it is, once a line opened it; the panel is always the same person's unless the scene follows the lines. */
    person: string;
    follows: boolean;
    result: boolean;
    menu: boolean;
    /** A search in the page, with no button or link beside it. */
    finds: boolean;
};

const Field = ({label}: { label: string }) => {
    const [value, onChange] = useState("");
    return <TextField label={label} value={value} onChange={onChange}/>;
};

export const FrameScene = ({log, first}: ExampleTools & { first?: Partial<FrameStage> }) => {
    const [stage, change] = useStage<FrameStage>({
        clinic: "عيادة النور", destinations: 3, waiting: 3, offline: false, call: "", panel: "", person: "علي حسن", follows: false, result: false, menu: false, finds: false, ...first,
    });
    const [search, setSearch] = useState("");
    const answered = (how: string) => () => {
        log(how);
        change({call: ""});
    };
    return (
        <Frame clinic={{name: stage.clinic, letter: "ن", logo: stage.logo ? {url: stage.logo} : undefined}}
               destinations={DESTINATIONS.slice(0, stage.destinations).map(([id, label, icon]) => ({id, label, icon, href: `?${id}`}))}
               current="today" onNavigate={log} person="سلمى" onLock={() => log("lock")} onReport={() => log("report")}
               bell={{count: stage.waiting, onPress: () => log("bell")}}
               search={<BarSearch label="ابحث عن مريض" text={search} onTextChange={setSearch} keyOf={name => name} nameOf={name => name}
                                  show={name => name} onChoose={name => log(`found ${name}`)} results={PEOPLE.filter(name => name.includes(search))}/>}
               call={stage.call === "loading" ? "loading" : {
                   call: stage.call ? {id: stage.call, number: 5, name: stage.call === "long" ? LONG_PERSON : "علي حسن", doctor: "د. هدى"} : null,
                   act: {label: "أدخل علي", onPress: answered("entered")}, onNoReply: answered("no reply"),
               }}
               offline={stage.offline ? "لا يوجد إنترنت. ما تضغطه الآن لا يُسجَّل." : undefined}>
            <PageTop title="مرضى اليوم" facts="3 ينتظرون" actions={<Button onPress={() => log("new")}>حجز جديد</Button>}
                     result={{
                         result: stage.result ? {id: 1, kind: "done", text: "وصل علي حسن.", number: 5, act: {onPress: () => log("undo")}} : null,
                         onClose: () => change({result: false}),
                     }}/>
            {stage.menu && <Menu items={[{id: "print", label: "اطبع القائمة", onPress: () => log("print")}]}/>}
            {stage.finds && <div><SearchField label="ابحث في القائمة" text="" onTextChange={() => {}} results={[]} keyOf={String} nameOf={String} show={String} onChoose={() => {}}/></div>}
            {stage.panel && (
                <Panel open subject={stage.person} title={stage.person} hasFields={stage.panel === "fields"} onClose={() => change({panel: ""})}
                       buttons={<Button kind="main" onPress={() => log("saved")}>احفظ التعديل</Button>}>
                    {stage.panel === "fields" ? Array.from({length: 14}, (_, index) => <Field key={index} label={`سؤال ${index + 1}`}/>)
                        : <p>آخر زيارة 19 ديسمبر: ألم متكرر في الكتف، متابعة بعد أسبوعين.</p>}
                </Panel>
            )}
            <ul className="flex flex-col gap-2 p-4">
                {PEOPLE.map((name, index) => (
                    <li key={name} className="flex flex-col gap-2">
                        <div className="flex min-h-row-list items-center gap-3">
                            <span className="grow">{name}</span>
                            <Button size="line" name={`افتح ${name}`} onPress={() => change({panel: "fields", ...(stage.follows && {person: name})})}>افتح</Button>
                        </div>
                        {index % 5 === 2 && <Field label={`ملاحظة ${name}`}/>}
                    </li>
                ))}
            </ul>
        </Frame>
    );
};
