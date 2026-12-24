import {useState} from "react";
import {CheckboxField} from "../../../../../src/ui/field/CheckboxField.tsx";
import {ChoiceField} from "../../../../../src/ui/field/ChoiceField.tsx";
import {SelectField} from "../../../../../src/ui/field/SelectField.tsx";
import {SwitchField} from "../../../../../src/ui/field/SwitchField.tsx";
import type {ChoiceFieldProps, Option} from "../../../../../src/ui/field/types.ts";
import {OfflineContext} from "../../../../../src/ui/root/offline.ts";
import type {Example, ExampleTools} from "../../Example.ts";
import {useWords} from "./useWords.ts";

type Words = [ar: string, en: string];
type Choice = { value: string; label: Words; note?: Words };

const VISITS: Choice[] = [{value: "first", label: ["كشف", "First visit"]}, {value: "again", label: ["إعادة", "Follow-up"]}, {value: "advice", label: ["استشارة", "Advice"]}];
const SENTENCES: Choice[] = [
    {value: "all", label: ["يظهر للسكرتيرة عند الحجز", "The secretary sees it when booking"], note: ["تقرؤه للمريض قبل أن تحجز.", "It is read to the patient before booking."]},
    {value: "doctor", label: ["يظهر للطبيب وحده عند فتح ملف المريض وقبل أن تبدأ الزيارة بوقت كافٍ", "Only the doctor sees it when the patient's file is opened, well before the visit starts"]},
    {value: "none", label: ["لا يظهر لأحد", "Nobody sees it"], note: ["يبقى محفوظًا.", "It stays saved."]},
];
const CITIES: Choice[] = [
    {value: "cairo", label: ["القاهرة", "Cairo"]}, {value: "giza", label: ["الجيزة", "Giza"]}, {value: "alex", label: ["الإسكندرية", "Alexandria"]},
    {value: "tanta", label: ["طنطا", "Tanta"]}, {value: "mansoura", label: ["المنصورة", "Mansoura"]}, {value: "zagazig", label: ["الزقازيق", "Zagazig"]},
    {value: "fayoum", label: ["الفيوم", "Fayoum"]}, {value: "minya", label: ["المنيا", "Minya"]}, {value: "assiut", label: ["أسيوط", "Assiut"]},
    {value: "sohag", label: ["سوهاج", "Sohag"]}, {value: "qena", label: ["قنا", "Qena"]}, {value: "aswan", label: ["أسوان", "Aswan"], note: ["تُحجز بالتليفون فقط.", "Booked by phone only."]},
];

type Props = { log: ExampleTools["log"]; label: Words; choices: Choice[]; start?: string; select?: boolean; clears?: boolean; help?: Words; error?: Words }
    & Pick<ChoiceFieldProps<string>, "layout" | "optional" | "readOnly" | "records">;

const Chosen = ({log, label, choices, start, select, clears, help, error, layout, ...props}: Props) => {
    const w = useWords();
    const [value, setValue] = useState<string | null>(start ?? null);
    const options: Option<string>[] = choices.map(choice => ({value: choice.value, label: w(...choice.label), note: choice.note && w(...choice.note)}));
    const shared = {
        ...props, label: w(...label), help: help && w(...help), error: error && w(...error), options, value,
        onChange: (next: string) => {
            setValue(next);
            log(`value: ${next}`);
        },
        onLeave: () => log("left"),
        onClear: clears ? () => {
            setValue(null);
            log("cleared");
        } : undefined,
    };
    return select ? <SelectField {...shared}/> : <ChoiceField {...shared} layout={layout}/>;
};

const OnOff = ({log, answer, label, start = false, box, records, words, help, error}: { log: ExampleTools["log"]; answer?: ExampleTools["answer"]; label: Words; start?: boolean; box?: boolean; records?: boolean; words?: [Words, Words]; help?: Words; error?: Words }) => {
    const w = useWords();
    const [on, setOn] = useState(start);
    const change = (next: boolean) => {
        log(`value: ${next}`);
        if (!answer) return setOn(next);
        return answer().then(outcome => {
            if (!outcome) setOn(next);
            return outcome;
        });
    };
    const texts = {label: w(...label), help: help && w(...help), error: error && w(...error)};
    return box ? <CheckboxField {...texts} records={records} checked={on} onChange={next => void change(next)}/>
        : <SwitchField {...texts} records={records} on={on} onChange={change} words={words && {on: w(...words[0]), off: w(...words[1])}}/>;
};

const OPEN: [Words, Words] = [["مفتوح", "Open"], ["مقفول", "Closed"]];

export const choiceExamples: Example[] = [
    {title: "Choice", show: ({log}) => <Chosen log={log} label={["نوع الزيارة", "Kind of visit"]} choices={VISITS}/>},
    {title: "Choice chosen", show: ({log}) => <Chosen log={log} label={["نوع الزيارة", "Kind of visit"]} choices={VISITS} start="again"/>},
    {title: "Choice under one another", show: ({log}) => <Chosen log={log} label={["من يرى التنبيه؟", "Who sees the alert?"]} choices={SENTENCES} layout="under" start="doctor"/>},
    {title: "Choice with help and error", show: ({log}) => <Chosen log={log} label={["نوع الزيارة", "Kind of visit"]} choices={VISITS} help={["يحدد السعر.", "It sets the price."]} error={["اختر نوع الزيارة.", "Choose the kind of visit."]}/>},
    {title: "Choice read-only", show: ({log}) => <Chosen log={log} label={["نوع الزيارة", "Kind of visit"]} choices={VISITS} start="first" readOnly/>},
    {title: "Choice that can be emptied", show: ({log}) => <Chosen log={log} label={["نوع الزيارة", "Kind of visit"]} choices={VISITS} start="again" optional clears/>},
    {title: "Select that can be emptied", show: ({log}) => <Chosen log={log} label={["المحافظة", "City"]} choices={CITIES} select start="tanta" optional clears/>},
    {title: "Select", show: ({log}) => <Chosen log={log} label={["المحافظة", "City"]} choices={CITIES} select/>},
    {title: "Select chosen", show: ({log}) => <Chosen log={log} label={["المحافظة", "City"]} choices={CITIES} select start="tanta" optional/>},
    {title: "Select with help and error", show: ({log}) => <Chosen log={log} label={["المحافظة", "City"]} choices={CITIES} select help={["التي يسكنها المريض.", "Where the patient lives."]} error={["اختر المحافظة.", "Choose the city."]}/>},
    {title: "Select read-only", show: ({log}) => <Chosen log={log} label={["المحافظة", "City"]} choices={CITIES} select readOnly/>},
    {title: "Switch", show: ({log}) => <OnOff log={log} label={["الحجز بالتليفون", "Booking by phone"]} words={OPEN}/>},
    {title: "Switch on", show: ({log}) => <OnOff log={log} label={["الحجز بالتليفون", "Booking by phone"]} words={OPEN} start help={["يحجز المريض وهو على الخط.", "The patient books while on the line."]}/>},
    {title: "Switch that works", show: ({log, answer}) => <OnOff log={log} answer={answer} label={["الحجز بالتليفون", "Booking by phone"]} words={OPEN}/>},
    {title: "Switch without words", show: ({log}) => <OnOff log={log} label={["صوت عند النداء", "Sound with a call"]} start/>},
    {title: "Switch with error", show: ({log}) => <OnOff log={log} label={["الحجز بالتليفون", "Booking by phone"]} words={OPEN} error={["لم يُحفظ. حاول مرة أخرى.", "Not saved. Try again."]}/>},
    {title: "Switch, offline", show: ({log}) => <OfflineContext value><OnOff log={log} records label={["الحجز بالتليفون", "Booking by phone"]} words={OPEN} start/></OfflineContext>},
    {title: "Checkbox, offline", show: ({log}) => <OfflineContext value><OnOff log={log} box records label={["أبلغ المريض", "Tell the patient"]} start/></OfflineContext>},
    {title: "Choice, offline", show: ({log}) => <OfflineContext value><Chosen log={log} records label={["نوع الزيارة", "Kind of visit"]} choices={VISITS} start="again" optional clears/></OfflineContext>},
    {title: "Select, offline", show: ({log}) => <OfflineContext value><Chosen log={log} records label={["المحافظة", "City"]} choices={CITIES} select start="tanta"/></OfflineContext>},
    {title: "Checkbox", show: ({log}) => <OnOff log={log} box label={["أبلغ المريض", "Tell the patient"]}/>},
    {title: "Checkbox checked", show: ({log}) => <OnOff log={log} box label={["أبلغ المريض", "Tell the patient"]} start help={["تصله رسالة بالموعد الجديد.", "A message with the new time is sent."]}/>},
    {title: "Checkbox with error", show: ({log}) => <OnOff log={log} box label={["قرأت التنبيه للمريض", "The alert was read to the patient"]} error={["اقرأ التنبيه أولًا.", "Read the alert first."]}/>},
];
