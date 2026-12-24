import {useState} from "react";
import {Button} from "../../../../src/ui/button/Button.tsx";
import {SearchField} from "../../../../src/ui/field/SearchField.tsx";
import {SelectField} from "../../../../src/ui/field/SelectField.tsx";
import type {ExampleTools} from "../Example.ts";
import {PEOPLE} from "./people.ts";

/** A field whose list lies over buttons that nothing guards: what is chosen goes, and one of them is there. */
export const OverButtons = ({log, field}: ExampleTools & { field: "select" | "search" }) => {
    const [kind, setKind] = useState<string | null>(null);
    const [text, setText] = useState("");
    return (
        <div className="flex flex-col bg-surface p-4">
            {field === "select" && <SelectField label="الطبيب" options={PEOPLE.slice(0, 5).map(name => ({value: name, label: name}))} value={kind} onChange={name => {
                log(`chosen ${name}`);
                setKind(name);
            }}/>}
            {field === "search" && <SearchField label="المريض" text={text} onTextChange={setText} results={PEOPLE.filter(name => name.includes(text)).slice(0, 5)}
                                                keyOf={String} nameOf={String} show={String} onChoose={name => log(`chosen ${name}`)}/>}
            {Array.from({length: 14}, (_, index) => <Button key={index} wide onPress={() => log(`under ${index + 1}`)}>{`موعد ${index + 1}`}</Button>)}
        </div>
    );
};
