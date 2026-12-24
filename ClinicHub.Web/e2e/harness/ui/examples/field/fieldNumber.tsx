import {useState} from "react";
import {MoneyField} from "../../../../../src/ui/field/MoneyField.tsx";
import {NumberField} from "../../../../../src/ui/field/NumberField.tsx";
import type {NumberFieldProps} from "../../../../../src/ui/field/types.ts";
import type {Example, ExampleTools} from "../../Example.ts";
import {useWords} from "./useWords.ts";

type Props = { log: ExampleTools["log"]; ar: string; en: string; start?: number | null; money?: boolean; unit?: [string, string]; help?: [string, string]; error?: [string, string] }
    & Omit<NumberFieldProps, "label" | "value" | "onChange" | "onLeave" | "unit" | "help" | "error">;

const Numeric = ({log, ar, en, start = null, money, unit, help, error, ...props}: Props) => {
    const w = useWords();
    const [value, setValue] = useState(start);
    const shared = {
        ...props, label: w(ar, en), help: help && w(...help), error: error && w(...error), value,
        onChange: (next: number | null) => {
            setValue(next);
            log(`value: ${next}`);
        },
        onLeave: () => log("left"),
    };
    return money ? <MoneyField {...shared}/> : <NumberField {...shared} unit={unit && w(...unit)}/>;
};

export const numberExamples: Example[] = [
    {title: "Number", show: ({log}) => <Numeric log={log} ar="العدد" en="Count"/>},
    {title: "Number with unit", show: ({log}) => <Numeric log={log} ar="العمر" en="Age" unit={["سنة", "years"]} min={0} max={120}/>},
    {title: "Number with decimals", show: ({log}) => <Numeric log={log} ar="الوزن" en="Weight" unit={["كجم", "kg"]} decimals={1} start={72.5}/>},
    {title: "Number below zero", show: ({log}) => <Numeric log={log} ar="الفرق" en="Difference" min={-10} max={10} decimals={2} start={-1.25}/>},
    {title: "Number with help and error", show: ({log}) => <Numeric log={log} ar="العمر" en="Age" unit={["سنة", "years"]} start={420}
        help={["بالسنوات.", "In years."]} error={["العمر من 0 إلى 120.", "The age is from 0 to 120."]}/>},
    {title: "Number read-only", show: ({log}) => <Numeric log={log} ar="العمر" en="Age" unit={["سنة", "years"]} start={29} readOnly/>},
    {title: "Money", show: ({log}) => <Numeric log={log} ar="سعر الكشف" en="Visit price" money start={1500}/>},
    {title: "Money empty", show: ({log}) => <Numeric log={log} ar="المبلغ" en="Amount" money optional/>},
    {title: "Money read-only", show: ({log}) => <Numeric log={log} ar="سعر الكشف" en="Visit price" money start={1500} readOnly/>},
    {title: "Money read-only and empty", show: ({log}) => <Numeric log={log} ar="سعر الكشف" en="Visit price" money readOnly/>},
];
