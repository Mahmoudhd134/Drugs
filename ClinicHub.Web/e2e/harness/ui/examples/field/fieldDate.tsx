import {useState} from "react";
import {DateField} from "../../../../../src/ui/field/DateField.tsx";
import {dayOf} from "../../../../../src/ui/field/days.ts";
import type {DateFieldProps, Day} from "../../../../../src/ui/field/types.ts";
import type {Example, ExampleTools} from "../../Example.ts";
import {useWords} from "./useWords.ts";

const day = (text: string) => dayOf(text)!;
const TODAY = day("2026-12-23");
const NEAR = [TODAY, day("2026-12-24"), day("2026-12-26"), day("2026-12-27")];

type Props = { log: ExampleTools["log"]; label?: [string, string]; start?: Day; help?: [string, string]; error?: [string, string] }
    & Pick<DateFieldProps, "near" | "min" | "max" | "optional" | "readOnly">;

const Dated = ({log, label = ["اليوم", "Day"], start, help, error, ...props}: Props) => {
    const w = useWords();
    const [value, setValue] = useState<Day | null>(start ?? null);
    return <DateField {...props} label={w(...label)} help={help && w(...help)} error={error && w(...error)} today={TODAY} value={value}
                      onChange={next => {
                          setValue(next);
                          log(`value: ${next}`);
                      }}
                      onLeave={() => log("left")}/>;
};

export const dateExamples: Example[] = [
    {title: "Date with near days", show: ({log}) => <Dated log={log} near={NEAR} min={TODAY} max={day("2027-03-31")}/>},
    {title: "Date near chosen", show: ({log}) => <Dated log={log} near={NEAR} min={TODAY} start={day("2026-12-24")}/>},
    {title: "Date on another day", show: ({log}) => <Dated log={log} near={NEAR} min={TODAY} max={day("2027-03-31")} start={day("2027-01-14")}/>},
    {title: "Date without near days", show: ({log}) => <Dated log={log} label={["تاريخ الميلاد", "Birth date"]} max={TODAY}/>},
    {title: "Date with help and error", show: ({log}) => <Dated log={log} near={NEAR} min={TODAY} help={["العيادة مغلقة يوم الجمعة.", "The clinic is closed on Friday."]} error={["اختر اليوم.", "Choose the day."]}/>},
    {title: "Date read-only", show: ({log}) => <Dated log={log} start={day("2027-01-01")} readOnly/>},
    {title: "Date read-only and empty", show: ({log}) => <Dated log={log} readOnly/>},
];
