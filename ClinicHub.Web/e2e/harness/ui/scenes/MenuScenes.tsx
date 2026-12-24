import {useState} from "react";
import {Button} from "../../../../src/ui/button/Button.tsx";
import {PressGuard} from "../../../../src/ui/button/PressGuard.tsx";
import {Menu} from "../../../../src/ui/menu/Menu.tsx";
import type {ExampleTools} from "../Example.ts";
import {PEOPLE} from "./people.ts";

/** A guarded list whose lines have a menu: «ألغِ الحجز» takes the line away, after the answer or at once. */
export const GuardedMenus = ({atOnce = false, log, answer}: ExampleTools & { atOnce?: boolean }) => {
    const [names, setNames] = useState(PEOPLE.slice(0, 8));
    const cancel = (name: string) => {
        log(`cancel ${name}`);
        const goes = () => setNames(now => now.filter(one => one !== name));
        return atOnce ? goes() : answer().then(outcome => {
            if (outcome !== "notDone") goes();
            return outcome;
        });
    };
    return (
        <PressGuard>
            <ul className="flex flex-col bg-surface p-4">
                {names.map(name => (
                    <li key={name} data-line className="flex min-h-row-list items-center gap-3">
                        <span className="grow">{name}</span>
                        <Button size="line" name={`أدخل ${name}`} onPress={() => log(`enter ${name}`)}>أدخل</Button>
                        <Menu of={name} items={[{id: "cancel", label: "ألغِ الحجز", onPress: () => cancel(name)}]}/>
                    </li>
                ))}
            </ul>
        </PressGuard>
    );
};

/** A guarded list whose lines are nearly all button, so that a line's menu lies over the buttons of the next lines. */
export const MenusOverLines = ({atOnce = false, log, answer}: ExampleTools & { atOnce?: boolean }) => {
    const act = (what: string, name: string) => {
        log(`${what} ${name}`);
        return atOnce ? undefined : answer();
    };
    return (
        <PressGuard>
            <ul className="flex flex-col bg-surface p-4">
                {PEOPLE.slice(0, 8).map(name => (
                    <li key={name} data-line className="flex min-h-row-list items-center gap-3">
                        <div className="grow"><Button size="line" wide name={`أدخل ${name}`} onPress={() => log(`enter ${name}`)}>أدخل</Button></div>
                        <Menu of={name} items={[
                            {id: "undo", label: "تراجع", onPress: () => act("undo", name)},
                            {id: "print", label: "اطبع", onPress: () => act("print", name)},
                            {id: "note", label: "أضف ملاحظة", onPress: () => act("note", name)},
                        ]}/>
                    </li>
                ))}
            </ul>
        </PressGuard>
    );
};

/** A menu that opens over buttons, outside any guard. */
export const MenuOverButtons = ({log}: ExampleTools) => (
    <div className="flex flex-col bg-surface p-4">
        <div><Menu items={[{id: "print", label: "اطبع", onPress: () => log("print")}, {id: "note", label: "أضف ملاحظة", onPress: () => log("note")}]}/></div>
        {[1, 2, 3, 4].map(number => <Button key={number} size="big" wide onPress={() => log(`under ${number}`)}>{`موعد ${number}`}</Button>)}
    </div>
);
