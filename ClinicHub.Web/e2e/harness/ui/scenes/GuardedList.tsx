import {useState} from "react";
import {Button} from "../../../../src/ui/button/Button.tsx";
import {PressGuard} from "../../../../src/ui/button/PressGuard.tsx";
import type {ExampleTools} from "../Example.ts";
import {PEOPLE} from "./people.ts";

const STEPS = ["وصل", "أدخل", "أنهِ"];

/** What a success does to the list: the same line's next step, the next line in its place, or something opened there. */
export const GuardedList = ({after, log, answer}: ExampleTools & { after: "next" | "moves" | "opens" }) => {
    const [people, setPeople] = useState(PEOPLE.map((name, index) => ({name, number: index + 1, step: 0})));
    const [opened, setOpened] = useState<number | null>(null);
    const act = async (person: (typeof people)[number]) => {
        log(`${STEPS[person.step]} ${person.name}`);
        await answer();
        if (after === "opens") setOpened(person.number);
        const next = {...person, step: (person.step + 1) % STEPS.length};
        setPeople(now => after === "moves"
            ? [...now.filter(one => one.number !== person.number), next]
            : now.map(one => one.number === person.number ? next : one));
    };
    return (
        <PressGuard>
            <ul className="flex flex-col bg-surface p-4">
                {people.flatMap(person => [
                    opened === person.number && (
                        <li key="opened" className="flex min-h-row-list items-center">
                            <Button size="line" wide onPress={() => log("opened")}>افتح الملف</Button>
                        </li>
                    ),
                    <li key={person.number} data-line className="flex min-h-row-list items-center gap-3">
                        <Button kind="quiet" size="line" name={`رقم ${person.number}`} onPress={() => log(`number ${person.number}`)}>{person.number}</Button>
                        <span className="grow">{person.name}</span>
                        <Button size="line" name={`${STEPS[person.step]} ${person.name}`} onPress={() => act(person)}>{STEPS[person.step]}</Button>
                    </li>,
                ])}
            </ul>
        </PressGuard>
    );
};
