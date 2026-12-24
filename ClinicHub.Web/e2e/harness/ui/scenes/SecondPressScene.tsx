import {useState} from "react";
import {List, Users} from "lucide-react";
import {Button} from "../../../../src/ui/button/Button.tsx";
import {PressGuard} from "../../../../src/ui/button/PressGuard.tsx";
import {SwitchField} from "../../../../src/ui/field/SwitchField.tsx";
import {Frame} from "../../../../src/ui/frame/Frame.tsx";
import {PageTop} from "../../../../src/ui/frame/PageTop.tsx";
import {Menu} from "../../../../src/ui/menu/Menu.tsx";
import {Panel} from "../../../../src/ui/panel/Panel.tsx";
import type {Result} from "../../../../src/ui/result/types.ts";
import type {Outcome} from "../../../../src/ui/types.ts";
import {ReturnStrip} from "../../../../src/ui/strip/ReturnStrip.tsx";
import {Window} from "../../../../src/ui/window/Window.tsx";
import type {ExampleTools} from "../Example.ts";
import {PEOPLE} from "./people.ts";

const DESTINATIONS = [{id: "today", label: "اليوم", icon: List, href: "?today"}, {id: "patients", label: "المرضى", icon: Users, href: "?patients"}];
const SOMEONE_NEW = "دينا رضا";

/**
 * A page like the reception's: whatever is pressed, something else soon stands in its place.
 * `line`: the line goes with its answer, at the press, or another line comes above it while the act runs.
 * `opens`: what a line's «تفاصيل» shows. `strip`: what is left to finish, whose act answers `done` or `opened`. `calls`: the
 * doctor's calls, one after another, whose act only opens the person's page.
 */
export const SecondPressScene = ({log, answer, line = "goes after", hasFiles = false, hasMenus = false, opens = "panel", strip, calls = false, waits = false}: ExampleTools & {
    /** A button at the other end of each line too, where no panel lies over it. */
    hasFiles?: boolean;
    /** The line's menu, whose first item is «وصل» too. */
    hasMenus?: boolean;
    line?: "goes after" | "goes at once" | "gets one above"; opens?: "panel" | "window"; strip?: "done" | "opened"; calls?: boolean;
    /** The acts of the strip and the call answer later, and only then the next person's stands there. */
    waits?: boolean;
}) => {
    const [names, setNames] = useState(PEOPLE.slice(0, 8));
    const [left, setLeft] = useState(PEOPLE.slice(0, 5));
    const [call, setCall] = useState(0);
    const [open, setOpen] = useState<string | null>(null);
    const [on, setOn] = useState(false);
    const [result, setResult] = useState<Result | null>(null);
    const goes = (name: string) => setNames(now => now.filter(one => one !== name));
    const arrive = async (name: string) => {
        log(`arrive ${name}`);
        if (line === "goes at once") goes(name);
        if (line === "gets one above") window.setTimeout(() => setNames(now => [SOMEONE_NEW, ...now]), 100);
        const outcome = await answer();
        if (outcome === "notDone") setResult({id: name, kind: "failed", text: `لم يُسجَّل وصول ${name}.`, act: {onPress: () => log(`again ${name}`)}});
        else if (line !== "goes at once") goes(name);
        return outcome;
    };
    const answered = (then: () => Outcome): Outcome | Promise<Outcome> => waits ? answer().then(then) : then();
    const close = () => {
        log("close");
        setOpen(null);
    };
    return (
        <Frame clinic={{name: "عيادة النور", letter: "ن"}} destinations={DESTINATIONS} current="today" onNavigate={log} person="سلمى" onLock={() => log("lock")}
               onReport={() => log("report")} bell={{count: 1, onPress: () => log("bell")}}
               call={calls ? {
                   call: {id: call, number: call + 1, name: PEOPLE[call], doctor: "د. هدى"}, onNoReply: () => log("no reply"),
                   act: {label: "أدخل", onPress: () => {
                       log(`send in ${PEOPLE[call]}`);
                       return answered(() => {
                           setCall(call + 1);
                           return "opened";
                       });
                   }},
               } : undefined}>
            <PageTop title="مرضى اليوم" result={{result, onClose: () => setResult(null)}}/>
            {strip && <ReturnStrip rest={count => `${count} آخرون`} onOpenRest={() => log("rest")} items={left.map(name => ({id: name, text: `حجز لم يكتمل: ${name}`, act: {
                label: "أكمل", name: `أكمل ${name}`, onPress: () => {
                    log(`continue ${name}`);
                    return answered(() => {
                        setLeft(now => now.filter(one => one !== name));
                        return strip === "opened" ? "opened" : undefined;
                    });
                },
            }}))}/>}
            <PressGuard>
                <ul className="flex flex-col bg-surface p-4">
                    {names.map(name => (
                        <li key={name} data-line className="flex min-h-row-list items-center gap-3">
                            {hasFiles && <Button size="line" name={`ملف ${name}`} onPress={() => log(`file ${name}`)}>ملف</Button>}
                            <span className="grow">{name}</span>
                            <Button size="line" name={`وصل ${name}`} onPress={() => arrive(name)}>وصل</Button>
                            <Button size="line" name={`تفاصيل ${name}`} onPress={() => {
                                log(`details ${name}`);
                                setOpen(name);
                                return "opened";
                            }}>تفاصيل</Button>
                            {hasMenus && <Menu of={name} items={[
                                {id: "arrive", label: "سجّل الوصول", onPress: () => arrive(name)},
                                {id: "print", label: "اطبع", onPress: () => log(`print ${name}`)},
                                {id: "note", label: "أضف ملاحظة", onPress: () => log(`note ${name}`)},
                            ]}/>}
                        </li>
                    ))}
                </ul>
            </PressGuard>
            <Panel open={opens === "panel" && open !== null} subject={open ?? ""} title={open ?? ""} onClose={close} hasFields>
                <SwitchField label="يكلَّم قبل الموعد" on={on} onChange={next => {
                    log(`switch ${next}`);
                    setOn(next);
                }}/>
                {/* Enough of them that one lies wherever a line's button was */}
                <div className="flex flex-col">{Array.from({length: 12}, (_, index) => <Button key={index} wide onPress={() => log(`in the panel ${index + 1}`)}>{`زيارة ${index + 1}`}</Button>)}</div>
            </Panel>
            <Window open={opens === "window" && open !== null} onClose={close} title={`تفاصيل ${open ?? ""}`} act={{label: "احفظ", onPress: () => log("saved")}}>كشف، 6:30 م</Window>
        </Frame>
    );
};
