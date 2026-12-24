import {useState} from "react";
import {SearchField} from "../../../../../src/ui/field/SearchField.tsx";
import type {Example, ExampleTools} from "../../Example.ts";
import {useWords} from "./useWords.ts";

type Person = { id: number; name: [string, string]; age: number; phone: string };
const PEOPLE: Person[] = [
    {id: 1, name: ["علي حسن", "Ali Hassan"], age: 29, phone: "01000000184"},
    {id: 2, name: ["علي حسن", "Ali Hassan"], age: 61, phone: "01000000771"},
    {id: 3, name: ["علياء محمود", "Aliaa Mahmoud"], age: 34, phone: "01000000302"},
    {id: 4, name: ["عبد الرحمن علي محمد عبد العزيز الشرقاوي", "Abdelrahman Ali Mohamed Abdelaziz El Sharkawy"], age: 7, phone: "01000000415"},
    {id: 5, name: ["منى علي", "Mona Ali"], age: 45, phone: "01000000520"},
    {id: 6, name: ["سمير علي", "Samir Ali"], age: 52, phone: "01000000633"},
    {id: 7, name: ["هدى علي", "Hoda Ali"], age: 19, phone: "01000000748"},
    {id: 8, name: ["كريم علي", "Karim Ali"], age: 3, phone: "01000000859"},
];

type How = "found" | "loading" | "late" | "changing" | "failed";

const People = ({log, start = "", how = "found", error, help, readOnly}: { log: ExampleTools["log"]; start?: string; how?: How; error?: [string, string]; help?: [string, string]; readOnly?: boolean }) => {
    const w = useWords();
    const [text, setText] = useState(start);
    const [late, setLate] = useState<string>();
    const [others, setOthers] = useState(false);
    const find = (typed: string) => PEOPLE.filter(person => w(...person.name).toLowerCase().includes(typed.trim().toLowerCase()) || person.phone.includes(typed.trim()));
    const results = how === "loading" || (how === "late" && late !== text) ? undefined
        : others ? find(text).slice(1).reverse() : find(text);
    return (
        <SearchField label={w("المريض", "Patient")} help={help && w(...help)} error={error && w(...error)} readOnly={readOnly} text={text}
                     onTextChange={next => {
                         setText(next);
                         log(`text: ${next}`);
                         if (how === "late") setTimeout(() => setLate(next), 800);
                         // The first of them goes and the rest turn round, 2 seconds after typing
                         setOthers(false);
                         if (how === "changing") setTimeout(() => setOthers(true), 2000);
                     }}
                     results={results} keyOf={person => person.id} nameOf={person => w(...person.name)}
                     show={person => (
                         <>
                             <bdi className="font-strong">{w(...person.name)}</bdi>
                             <span className="flex flex-wrap gap-x-2 text-support text-ink-soft">
                                 <span>{w(`${person.age} سنة`, `${person.age}`)}</span>
                                 <bdi dir="ltr">{person.phone}</bdi>
                             </span>
                         </>
                     )}
                     onSearchAgain={how === "failed" ? () => log("search again") : undefined}
                     onChoose={person => log(`chosen: ${person.id}`)}
                     onLeave={() => log("left")}
                     nothingFound={
                         <div className="flex flex-col items-start gap-2">
                             <p>{w("لا مريض باسم", "No patient named")} «<bdi>{text}</bdi>»</p>
                             <button type="button" className="focus-ring min-h-control rounded-control font-label text-main-ink" onClick={() => log(`new: ${text}`)}>
                                 {w("سجّل مريضًا جديدًا", "Add a new patient")}
                             </button>
                         </div>
                     }/>
    );
};

export const searchExamples: Example[] = [
    {title: "Search", show: ({log}) => <People log={log}/>},
    {title: "Search with text", show: ({log}) => <People log={log} start="ali" help={["الاسم أو الموبايل أو رقم الملف.", "Name, mobile or file number."]}/>},
    {title: "Search still looking", show: ({log}) => <People log={log} how="loading"/>},
    {title: "Search that failed", show: ({log}) => <People log={log} how="failed"/>},
    {title: "Search with late results", show: ({log}) => <People log={log} how="late"/>},
    {title: "Search with changing results", show: ({log}) => <People log={log} how="changing"/>},
    {title: "Search with error", show: ({log}) => <People log={log} error={["اختر المريض.", "Choose the patient."]}/>},
    {title: "Search read-only", show: ({log}) => <People log={log} start="منى علي" readOnly/>},
];
