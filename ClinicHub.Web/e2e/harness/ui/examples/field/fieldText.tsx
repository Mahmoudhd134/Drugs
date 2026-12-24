import {useState} from "react";
import {TextField} from "../../../../../src/ui/field/TextField.tsx";
import type {TextFieldProps} from "../../../../../src/ui/field/types.ts";
import {Button} from "../../../../../src/ui/button/Button.tsx";
import {OfflineContext} from "../../../../../src/ui/root/offline.ts";
import type {Example, ExampleTools} from "../../Example.ts";
import {useWords} from "./useWords.ts";

type Props = { log: ExampleTools["log"]; ar: string; en: string; start?: string; help?: [string, string]; error?: [string, string] }
    & Omit<TextFieldProps, "label" | "value" | "onChange" | "onLeave" | "help" | "error">;

const Text = ({log, ar, en, start = "", help, error, ...props}: Props) => {
    const w = useWords();
    const [value, setValue] = useState(start);
    return <TextField {...props} label={w(ar, en)} help={help && w(...help)} error={error && w(...error)} value={value}
                      onChange={next => {
                          setValue(next);
                          log(`value: ${next}`);
                      }}
                      onLeave={() => log("left")}/>;
};

const PhoneChecked = ({log}: Pick<ExampleTools, "log">) => {
    const w = useWords();
    const [value, setValue] = useState("");
    const [error, setError] = useState<string>();
    return <TextField kind="phone" label={w("الموبايل", "Mobile")} help={w("11 رقمًا يبدأ بـ 01.", "11 digits that start with 01.")} error={error} value={value}
                      onChange={next => {
                          setValue(next);
                          setError(undefined);
                          log(`value: ${next}`);
                      }}
                      onLeave={() => {
                          log("left");
                          setError(/^(?:\+20|0)1\d{9}$/.test(value) ? undefined : w("الرقم ناقص. اكتب 11 رقمًا.", "The number is too short. Write 11 digits."));
                      }}/>;
};

/** The error comes and goes when the field is left, above the button that may be the reason for leaving. */
const CheckedWhenLeft = ({log}: { log: ExampleTools["log"] }) => {
    const w = useWords();
    const [value, setValue] = useState("");
    const [error, setError] = useState<string>();
    return (
        <div className="flex flex-col items-start gap-4">
            <TextField label={w("الاسم", "Name")} value={value} onChange={setValue} error={error}
                       onLeave={() => setError(value === "" ? w("اكتب الاسم.", "Write the name.") : undefined)}/>
            <Button kind="main" onPress={() => log("save")}>{w("احفظ", "Save")}</Button>
        </div>
    );
};

export const textExamples: Example[] = [
    {title: "Text", show: ({log}) => <Text log={log} ar="الاسم" en="Name"/>},
    {title: "Text with help", show: ({log}) => <Text log={log} ar="الاسم" en="Name" start="منى سمير" help={["كما في البطاقة.", "As on the identity card."]}/>},
    {title: "Text with help and error", show: ({log}) => <Text log={log} ar="الاسم" en="Name" help={["كما في البطاقة.", "As on the identity card."]} error={["اكتب الاسم.", "Write the name."]}/>},
    {title: "Text optional", show: ({log}) => <Text log={log} ar="العنوان" en="Address" optional/>},
    {title: "Text short", show: ({log}) => <Text log={log} ar="رقم الملف" en="File number" short maxLength={6}/>},
    {title: "Text of many lines", show: ({log}) => <Text log={log} ar="ملاحظة" en="Note" long
        start={"السطر الأول من الملاحظة.\nالسطر الثاني، وهو أطول من الأول حتى يلتف على الشاشات الصغيرة ويكبر معه الحقل من غير أن يختفي منه شيء.\nالثالث.\nالرابع."}/>},
    {title: "Text read-only", show: ({log}) => <Text log={log} ar="الاسم" en="Name" start="عبد الرحمن محمد عبد العزيز الشرقاوي" readOnly/>},
    {title: "Text read-only and empty", show: ({log}) => <Text log={log} ar="العنوان" en="Address" readOnly/>},
    {title: "Text, offline", show: ({log}) => <OfflineContext value><Text log={log} ar="ملاحظة" en="Note" long records/></OfflineContext>},
    {title: "Phone", show: ({log}) => <PhoneChecked log={log}/>},
    {title: "Phone read-only", show: ({log}) => <Text log={log} ar="الموبايل" en="Mobile" kind="phone" start="+201000000184" readOnly/>},
    {title: "Pin", show: ({log}) => <Text log={log} ar="الرقم السري" en="PIN" kind="pin" short maxLength={4}/>},
    {title: "Long text", show: ({log}) => <Text log={log} ar="ما الذي يحب المريض أن يعرفه الطبيب قبل أن تبدأ الزيارة القادمة في العيادة؟" en="What would the patient like the doctor to know before the next visit at the clinic starts?"
        start="عبد الرحمن محمد عبد العزيز الشرقاوي المنصوري" help={["جملة طويلة تشرح ما يُكتب هنا حتى تلتف على سطرين على شاشة الموبايل الصغيرة.", "A long sentence that says what to write here, so that it wraps on a small phone."]}
        error={["هذا النص أطول من المسموح، ولم يُحفظ شيء. اختصره إلى جملة واحدة ثم احفظ.", "This text is longer than allowed and nothing was saved. Shorten it to one sentence, then save."]}/>},
    {title: "Checked when left", show: ({log}) => <CheckedWhenLeft log={log}/>},
];
