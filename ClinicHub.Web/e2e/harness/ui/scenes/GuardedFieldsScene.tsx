import {useState} from "react";
import {PressGuard} from "../../../../src/ui/button/PressGuard.tsx";
import {CheckboxField} from "../../../../src/ui/field/CheckboxField.tsx";
import {ChoiceField} from "../../../../src/ui/field/ChoiceField.tsx";
import {SelectField} from "../../../../src/ui/field/SelectField.tsx";
import {SwitchField} from "../../../../src/ui/field/SwitchField.tsx";
import type {ExampleTools} from "../Example.ts";
import {PEOPLE} from "./people.ts";

/** Enough of them that the list lies over the next lines. */
const MANY = [1, 2, 3, 4, 5].map(number => ({value: `${number}`, label: `اختيار ${number}`}));
const ANSWERS = [{value: "yes", label: "نعم"}, {value: "no", label: "لا"}];

/** A guarded list with a field on each line that saves by itself: once it is changed its line goes, or stays. */
export const GuardedFields = ({log, field, stays = false}: ExampleTools & { field: "switch" | "checkbox" | "choice" | "select"; stays?: boolean }) => {
    const [names, setNames] = useState(PEOPLE.slice(0, 5));
    const [values, setValues] = useState<Record<string, string>>({});
    const change = (name: string, value: string) => {
        log(`${name}: ${value}`);
        setValues(now => ({...now, [name]: value}));
        if (!stays) setNames(now => now.filter(one => one !== name));
    };
    return (
        <PressGuard>
            <ul className="flex flex-col bg-surface p-4">
                {names.map(name => (
                    <li key={name} data-line className="flex min-h-row-list flex-col justify-center">
                        {field === "switch" && <SwitchField label={name} on={values[name] === "on"} onChange={on => change(name, on ? "on" : "off")}/>}
                        {field === "checkbox" && <CheckboxField label={name} checked={values[name] === "on"} onChange={on => change(name, on ? "on" : "off")}/>}
                        {field === "choice" && <ChoiceField label={name} options={ANSWERS} value={values[name] ?? null} onChange={value => change(name, value)}/>}
                        {field === "select" && <SelectField label={name} options={MANY} value={values[name] ?? null} onChange={value => change(name, value)}/>}
                    </li>
                ))}
            </ul>
        </PressGuard>
    );
};
