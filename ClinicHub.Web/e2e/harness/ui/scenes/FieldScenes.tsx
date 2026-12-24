import {useEffect, useState} from "react";
import {Button} from "../../../../src/ui/button/Button.tsx";
import {ChoiceField} from "../../../../src/ui/field/ChoiceField.tsx";
import {DateField} from "../../../../src/ui/field/DateField.tsx";
import {dayOf} from "../../../../src/ui/field/days.ts";
import {SelectField} from "../../../../src/ui/field/SelectField.tsx";
import {TextField} from "../../../../src/ui/field/TextField.tsx";
import type {Day} from "../../../../src/ui/field/types.ts";
import {Menu} from "../../../../src/ui/menu/Menu.tsx";
import {Loading} from "../../../../src/ui/placeholder/Loading.tsx";
import {Placeholder} from "../../../../src/ui/placeholder/Placeholder.tsx";
import {cx} from "../../../../src/ui/cx.ts";
import type {ExampleTools} from "../Example.ts";
import {PEOPLE} from "./people.ts";

const TODAY = dayOf("2026-12-23")!;
const NEAR = [TODAY, dayOf("2026-12-24")!, dayOf("2026-12-26")!];
const KINDS = ["كشف", "إعادة", "متابعة", "استشارة", "أشعة", "تحاليل", "جراحة", "تقرير"].map((label, value) => ({value, label}));

export const Choice = () => {
    const [value, onChange] = useState<number | null>(null);
    return <div className="p-4"><ChoiceField label="نوع الزيارة" options={KINDS.slice(0, 3)} value={value} onChange={onChange}/></div>;
};

const List = ({number}: { number: number }) => {
    const [value, onChange] = useState<number | null>(null);
    return <SelectField label={`قائمة ${number}`} options={KINDS} value={value} onChange={onChange}/>;
};

/** An opener at each corner and edge of the screen. */
export const Corners = ({kind, log}: ExampleTools & { kind: "menu" | "list" }) => (
    <div className="fixed inset-0 grid grid-cols-3 content-between bg-ground">
        {Array.from({length: 9}, (_, place) => (
            <div key={place} className={cx("flex", place % 3 === 1 && "justify-center", place % 3 === 2 && "justify-end")}>
                {place !== 4 && (kind === "list" ? <List number={place + 1}/> : (
                    <Menu of={PEOPLE[place]} items={KINDS.map(({value, label}) => ({id: label, label: `${label} لعلي حسن`, onPress: () => log(`item ${value}`)}))}/>
                ))}
            </div>
        ))}
    </div>
);

/** One field with a calendar, at the place chosen in `place` (row and column, 0 to 2). */
export const CalendarAnywhere = () => {
    const [value, onChange] = useState<Day | null>(null);
    const [place, setPlace] = useState("0 0");
    const [row, column] = place.split(" ");
    return (
        <>
            <select aria-label="place" value={place} onChange={event => setPlace(event.target.value)} className="min-h-target min-w-target">
                {["0 0", "0 1", "0 2", "1 0", "1 2", "2 0", "2 1", "2 2"].map(one => <option key={one}>{one}</option>)}
            </select>
            <div className={cx("fixed inset-x-0 bottom-0 top-12 flex bg-ground", row === "1" && "items-center", row === "2" && "items-end",
                row === "0" && "items-start", column === "1" && "justify-center", column === "2" && "justify-end")}>
                <DateField key={place} label="يوم الزيارة" near={NEAR} today={TODAY} value={value} onChange={onChange}/>
            </div>
        </>
    );
};

export const TallMenu = ({log}: ExampleTools) => (
    <div className="p-4">
        <Menu items={Array.from({length: 40}, (_, index) => ({id: `${index}`, label: `اختيار ${index + 1}`, onPress: () => log(`item ${index + 1}`)}))}/>
    </div>
);

export const Loads = ({answer}: ExampleTools) => {
    const [came, setCame] = useState(false);
    useEffect(() => {
        void answer().then(() => setCame(true));
    }, [answer]);
    return (
        <div className="flex flex-col gap-4 p-4">
            <p>قبل القائمة</p>
            {came ? <h2 className="text-title leading-tight font-strong">مرضى اليوم</h2> : <Loading><Placeholder shape="title"/></Loading>}
            <p>بعد العنوان</p>
            {came ? <p>{PEOPLE[0]}</p> : <Loading><Placeholder shape="text"/></Loading>}
            <p>بعد السطر</p>
            {came ? (
                <ul>{PEOPLE.slice(0, 3).map(name => <li key={name} className="flex min-h-row-list items-center">{name}</li>)}</ul>
            ) : <Loading><Placeholder shape="row" count={3}/></Loading>}
            <p>بعد القائمة</p>
        </div>
    );
};

/** A field that must be filled, looked at when it is left, over the button that saves. */
export const LooksOnLeaving = ({start, log}: ExampleTools & { start: string }) => {
    const [text, setText] = useState(start);
    const [error, setError] = useState<string | undefined>("اكتب السبب.");
    const [isLooked, setIsLooked] = useState(start !== "");
    return (
        <div className="flex flex-col items-start gap-4 p-4">
            <TextField label="السبب" value={text} onChange={setText} error={isLooked ? error : undefined}
                       onLeave={() => {
                           setIsLooked(true);
                           setError(text.trim().length > 3 ? undefined : "اكتب السبب.");
                       }}/>
            <Button kind="main" onPress={() => log("saved")}>احفظ</Button>
        </div>
    );
};
