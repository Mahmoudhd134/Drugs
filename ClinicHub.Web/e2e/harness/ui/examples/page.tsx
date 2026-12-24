import {useState} from "react";
import {List, Users} from "lucide-react";
import {Button} from "../../../../src/ui/button/Button.tsx";
import {TextField} from "../../../../src/ui/field/TextField.tsx";
import {Frame} from "../../../../src/ui/frame/Frame.tsx";
import {MainButton} from "../../../../src/ui/frame/MainButton.tsx";
import {PageTop} from "../../../../src/ui/frame/PageTop.tsx";
import {Panel} from "../../../../src/ui/panel/Panel.tsx";
import type {Result} from "../../../../src/ui/result/types.ts";
import {ReturnStrip} from "../../../../src/ui/strip/ReturnStrip.tsx";
import type {Example, ExampleTools} from "../Example.ts";
import {InLanguage, type Say} from "../InLanguage.tsx";

/** The example of a whole page at the end of docs/design/ui-parts.md. A Frame fills the page: open it with `example`. */
type PageProps = ExampleTools & { say: Say };

const staffOf = (say: Say) => [
    {id: 1, name: say("منى سعيد", "Mona Said"), job: say("سكرتيرة", "Secretary")},
    {id: 2, name: say("كريم فؤاد", "Karim Fouad"), job: say("محاسب", "Accountant")},
    {id: 3, name: say("هدى سالم", "Hoda Salem"), job: say("طبيبة", "Doctor")},
];

/** Only what is its own: no Frame. */
const Staff = ({say, log, answer, check}: PageProps) => {
    const [open, setOpen] = useState<number | null>(null);
    const [result, setResult] = useState<Result | null>(null);
    /** What was typed for each person, until it is known that it was saved. */
    const [reasons, setReasons] = useState<Record<number, string>>({});
    const staff = staffOf(say);
    const person = staff.find(({id}) => id === open);

    const isDone = ({id, name}: { id: number; name: string }) => {
        setResult({id: Date.now(), kind: "done", text: say(`توقف دخول ${name}`, `${name}'s access was stopped`)});
        setReasons(was => ({...was, [id]: ""}));
    };
    const checkNow = async (person: { id: number; name: string }) => {
        log(`check ${person.name}`);
        if (await check()) return isDone(person);
        setResult({id: Date.now(), kind: "failed", text: say(`لم يتوقف دخول ${person.name}`, `${person.name}'s access wasn't stopped`)});
        setOpen(person.id);
    };
    const stop = async (person: { id: number; name: string }) => {
        const {name} = person;
        log(`stop ${name}`);
        const outcome = await answer();
        if (!outcome) isDone(person);
        else if (outcome === "notDone") setResult({id: Date.now(), kind: "failed", text: say("لم يُحفظ. حاول مرة أخرى.", "Not saved. Try again.")});
        else {
            const text = say("لا نعرف هل توقف الدخول. تأكد قبل أن تكرر.", "We don't know if access was stopped. Check before you repeat it.");
            // Named «تأكد الآن» by the message itself
            setResult({id: Date.now(), kind: "unknown", text, act: {onPress: () => checkNow(person)}});
        }
        // Not done: the button stays, to try again. Unknown: only the check is left to press, in the result
        if (outcome !== "notDone") setOpen(null);
        return outcome;
    };

    return (
        <>
            <PageTop title={say("الموظفون", "Staff")} result={{result, onClose: () => setResult(null)}}/>
            <ul className="line-between rounded-surface bg-surface shadow-raised">
                {staff.map(({id, name, job}) => (
                    <li key={id} data-line className="flex min-h-row-list items-center gap-3 px-4 py-1">
                        <button type="button" onClick={() => setOpen(id)} className="focus-ring min-h-target min-w-0 flex-1 rounded-mark text-start font-strong wrap-break-word">
                            <bdi>{name}</bdi>
                        </button>
                        <span className="text-ink-soft">{job}</span>
                    </li>
                ))}
            </ul>
            <Panel
                open={person !== undefined}
                onClose={() => setOpen(null)}
                subject={person?.id ?? 0}
                title={person?.name ?? ""}
                buttons={person && <Button kind="danger" records onPress={() => stop(person)}>{say(`أوقف دخول ${person.name}`, `Stop ${person.name}'s access`)}</Button>}
            >
                {person && (
                    <div className="flex flex-col gap-6">
                        <p>{person.job}</p>
                        <TextField label={say("السبب", "Reason")} optional value={reasons[person.id] ?? ""} onChange={reason => setReasons(was => ({...was, [person.id]: reason}))}/>
                    </div>
                )}
            </Panel>
            <ReturnStrip
                items={[{id: "draft", text: say("إضافة لم تكتمل: سارة", "Not added yet: Sara"), act: {label: say("أكمل", "Continue"), onPress: () => log("continue")}}]}
                rest={count => say(`${count} أخرى`, `${count} more`)}
                onOpenRest={() => log("rest")}
            />
            <MainButton onPress={() => log("add")}>{say("أضف موظفًا", "Add a member of staff")}</MainButton>
        </>
    );
};

/** The app's side: one Frame round every page. */
const Shell = ({offline, ...page}: PageProps & { offline?: boolean }) => {
    const {say, log} = page;
    const [current, setCurrent] = useState("staff");
    return (
        <Frame
            clinic={{name: say("عيادة النور", "El Nour Clinic"), letter: say("ن", "N")}}
            destinations={[
                {id: "staff", label: say("الموظفون", "Staff"), icon: Users, href: "/staff"},
                {id: "other", label: say("صفحة أخرى", "Another page"), icon: List, href: "/other"},
            ]}
            current={current}
            onNavigate={href => setCurrent(href.slice(1))}
            person={say("منى", "Mona")}
            onLock={() => log("lock")}
            onReport={() => log("report")}
            offline={offline ? say("لا يوجد إنترنت. ما تضغطه الآن لا يُسجَّل.", "No internet. What you press now isn't recorded.") : undefined}
        >
            {current === "staff" ? <Staff {...page}/> : <PageTop title={say("صفحة أخرى", "Another page")}/>}
        </Frame>
    );
};

export const examples: Example[] = [
    {title: "Whole page", show: tools => <InLanguage>{say => <Shell say={say} {...tools}/>}</InLanguage>},
    {title: "Whole page, offline", show: tools => <InLanguage>{say => <Shell offline say={say} {...tools}/>}</InLanguage>},
];
