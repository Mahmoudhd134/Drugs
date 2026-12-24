import {useState} from "react";
import {Ban, Pencil} from "lucide-react";
import {EmptyBlock} from "../../../../src/ui/block/EmptyBlock.tsx";
import {ErrorBlock} from "../../../../src/ui/block/ErrorBlock.tsx";
import {Button} from "../../../../src/ui/button/Button.tsx";
import {Line} from "../../../../src/ui/list/Line.tsx";
import {List} from "../../../../src/ui/list/List.tsx";
import {StateMark} from "../../../../src/ui/mark/StateMark.tsx";
import {Loading} from "../../../../src/ui/placeholder/Loading.tsx";
import {Placeholder} from "../../../../src/ui/placeholder/Placeholder.tsx";
import type {Example, ExampleTools} from "../Example.ts";
import {InLanguage, type Say} from "../InLanguage.tsx";

type Tools = ExampleTools & { say: Say };
type Patient = { id: number; name: string; age: string; state: string; reason?: string; isLong?: boolean };

const patientsOf = (say: Say): Patient[] => [
    {id: 1, name: say("سلمى فاروق", "Salma Farouk"), age: say("34 سنة", "34 years"), state: say("وصلت 6:10 م", "Arrived 6:10 PM")},
    {id: 2, name: say("طارق عادل", "Tarek Adel"), age: say("7 سنوات", "7 years"), state: say("وصل 6:20 م", "Arrived 6:20 PM"), reason: say("تقدّم: مستعجل", "Went ahead: urgent")},
    {id: 3, name: say("هدى كامل", "Hoda Kamel"), age: say("61 سنة", "61 years"), state: say("لم تصل", "Not here yet")},
    {id: 11, name: say("كريم فؤاد", "Karim Fouad"), age: say("45 سنة", "45 years"), state: say("لم يصل", "Not here yet")},
];
const longOf = (say: Say): Patient => ({
    id: 128, isLong: true,
    name: say("عبد الرحمن محمد عبد العزيز إبراهيم السيد", "Abdelrahman Mohamed Abdelaziz Ibrahim Elsayed"),
    age: say("سنة و11 شهرًا", "1 year and 11 months"),
    state: say("وصل 6:35 م", "Arrived 6:35 PM"),
    reason: say("تقدّم بطلب من الطبيب لأن الحالة لا تنتظر", "Went ahead because the doctor asked, as it can't wait"),
});
const byNumber = (count: number, say: Say): Patient[] => Array.from({length: count}, (_, index) =>
    ({id: index + 1, name: say(`مريض ${index + 1}`, `Patient ${index + 1}`), age: say("34 سنة", "34 years"), state: say("لم يصل", "Not here yet")}));

const label = (say: Say) => say("المرضى", "Patients");
const phone = "0100 000 0184";

/** Everything a line can have. */
const FullLine = ({patient, say, log, answer, isOpen, onOpen}: Tools & { patient: Patient; isOpen?: boolean; onOpen?: () => void }) => {
    const {id, name, age, state, reason, isLong} = patient;
    return (
        <Line
            id={id}
            mark={String(id)}
            name={name}
            facts={[age, phone]}
            state={<StateMark tone={isLong ? "caller" : "plain"}>{state}</StateMark>}
            reason={reason}
            act={{label: say("أدخل", "Call in"), name: say(`أدخل ${name}`, `Call in ${name}`), records: true, onPress: () => {
                log(`act ${id}`);
                return answer();
            }}}
            menu={[
                {id: "edit", label: say("عدّل الحجز", "Change the booking"), icon: Pencil, opensWindow: true, onPress: () => log(`edit ${id}`)},
                {id: "cancel", label: say("ألغِ الحجز", "Cancel the booking"), icon: Ban, danger: true, records: true, onPress: () => log(`cancel ${id}`)},
            ]}
            open={{onPress: () => {
                log(`open ${id}`);
                onOpen?.();
            }}}
            isOpen={isOpen}
        />
    );
};

/** A press on a line opens it, on the same one again closes it. */
const OneOpen = (tools: Tools) => {
    const [open, setOpen] = useState<number | null>(2);
    return (
        <List label={label(tools.say)}>
            {patientsOf(tools.say).map(patient =>
                <FullLine key={patient.id} {...tools} patient={patient} isOpen={patient.id === open} onOpen={() => setOpen(was => was === patient.id ? null : patient.id)}/>)}
        </List>
    );
};

/** The act takes its line away; after the last one the list is empty. */
const LinesGo = ({say, log, answer}: Tools) => {
    const [patients, setPatients] = useState(() => patientsOf(say));
    return (
        <section aria-labelledby="waiting" className="flex flex-col gap-3">
            <h2 id="waiting" tabIndex={-1} className="text-section font-strong outline-none">{say("ينتظرون", "Waiting")}</h2>
            {patients.length === 0 ? <EmptyBlock kind="allDone" text={say("لا أحد ينتظر.", "Nobody is waiting.")}/> : (
                <List label={say("ينتظرون", "Waiting")}>
                    {patients.map(({id, name}) => (
                        <Line
                            key={id} id={id} name={name}
                            open={{onPress: () => {
                                log(`open ${id}`);
                                return "opened";
                            }}}
                            act={{label: say("أدخل", "Call in"), name: say(`أدخل ${name}`, `Call in ${name}`), onPress: async () => {
                                log(`act ${id}`);
                                const outcome = await answer();
                                if (!outcome) setPatients(was => was.filter(patient => patient.id !== id));
                                return outcome;
                            }}}
                        />
                    ))}
                </List>
            )}
        </section>
    );
};

/** What another device does comes by itself, half a second after the press, so the focus can be put on a line first. */
const LinesMove = ({say, log}: Tools) => {
    const [patients, setPatients] = useState(() => patientsOf(say));
    const later = (change: (was: Patient[]) => Patient[]) => () => void window.setTimeout(() => setPatients(change), Number(new URLSearchParams(window.location.search).get("wait") ?? 600));
    return (
        <div className="flex flex-col gap-3">
            <div className="flex flex-wrap gap-2">
                <Button onPress={later(was => [{...longOf(say), id: Math.max(...was.map(({id}) => id)) + 1}, ...was])}>{say("يأتي آخر", "One comes")}</Button>
                <Button onPress={later(was => was.slice(1))}>{say("يذهب الأول", "The first goes")}</Button>
                <Button onPress={later(was => [...was].reverse())}>{say("ينعكس الترتيب", "The order turns")}</Button>
            </div>
            <List label={label(say)}>
                {patients.map(({id, name, age}) => (
                    <Line key={id} id={id} name={name} facts={[age]} open={{onPress: () => log(`open ${id}`)}}
                          act={{label: say("أدخل", "Call in"), name: say(`أدخل ${name}`, `Call in ${name}`), onPress: () => log(`act ${id}`)}}/>
                ))}
            </List>
        </div>
    );
};

const Many = ({say, log, answer}: Tools) => {
    const [shown, setShown] = useState(50);
    const total = 120;
    return (
        <List
            label={label(say)}
            more={{shown, total, onMore: async () => {
                log("more");
                const outcome = await answer();
                if (!outcome) setShown(was => Math.min(was + 50, total));
                return outcome;
            }}}
        >
            {byNumber(shown, say).map(({id, name, age, state}) =>
                <Line key={id} id={id} mark={String(id)} name={name} facts={[age]} state={<StateMark>{state}</StateMark>} open={{onPress: () => log(`open ${id}`)}}/>)}
        </List>
    );
};

const full = (tools: ExampleTools, patients: (say: Say) => Patient[], busy?: boolean) => (
    <InLanguage>{say => <List label={label(say)} busy={busy}>{patients(say).map(patient => <FullLine key={patient.id} {...tools} say={say} patient={patient}/>)}</List>}</InLanguage>
);

export const examples: Example[] = [
    {title: "Names", show: () => <InLanguage>{say => (
        <List label={label(say)}>
            <Line id={1} name={say("سلمى فاروق", "Salma Farouk")}/>
            <Line id={2} name={say("طارق عادل", "Tarek Adel")}/>
        </List>
    )}</InLanguage>},
    {title: "Whole lines", show: tools => full(tools, patientsOf)},
    {title: "Links", show: ({log}) => <InLanguage>{say => (
        <List label={say("الخدمات", "Services")}>
            {[["checkup", say("كشف", "Visit"), say("300 ج", "EGP 300")], ["followup", say("متابعة", "Follow-up"), null], ["glasses", say("كشف نظارة", "Glasses visit"), say("1,250 ج", "EGP 1,250")]].map(([id, name, price]) => (
                <Line key={id} id={id!} name={name!} facts={[price, say("15 دقيقة", "15 minutes")]} reason={price ? undefined : say("بلا سعر", "No price")}
                      open={{href: `?part=list&service=${id}`, onNavigate: () => log(`go ${id}`)}}/>
            ))}
        </List>
    )}</InLanguage>},
    {title: "One is open", show: tools => <InLanguage>{say => <OneOpen {...tools} say={say}/>}</InLanguage>},
    {title: "Acts without opening", show: ({log}) => <InLanguage>{say => (
        <List label={say("ينتظر ردًا", "Waiting for a reply")}>
            {patientsOf(say).slice(0, 2).map(({id, name, reason}) => (
                <Line key={id} id={id} name={name} reason={reason} act={{label: say("اتصل", "Call"), name: say(`اتصل: ${name}`, `Call ${name}`), onPress: () => log(`act ${id}`)}}
                      menu={[{id: "later", label: say("لاحقًا", "Later"), onPress: () => log(`later ${id}`)}]}/>
            ))}
        </List>
    )}</InLanguage>},
    {title: "Long text", show: tools => full(tools, say => [longOf(say), ...patientsOf(say).slice(0, 2)])},
    {title: "Lines go", show: tools => <InLanguage>{say => <LinesGo {...tools} say={say}/>}</InLanguage>},
    {title: "Lines move", show: tools => <InLanguage>{say => <LinesMove {...tools} say={say}/>}</InLanguage>},
    {title: "Loading", show: () => <Loading><Placeholder shape="row" count={4}/></Loading>},
    {title: "Loading again", show: tools => full(tools, patientsOf, true)},
    {title: "Failed", show: ({answer}) => <ErrorBlock onTryAgain={answer}/>},
    {title: "Many", show: tools => <InLanguage>{say => <Many {...tools} say={say}/>}</InLanguage>},
];
