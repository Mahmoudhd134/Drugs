import {useState} from "react";
import {List, Users} from "lucide-react";
import {Button} from "../../../../src/ui/button/Button.tsx";
import {ChoiceField} from "../../../../src/ui/field/ChoiceField.tsx";
import {DateField} from "../../../../src/ui/field/DateField.tsx";
import {MoneyField} from "../../../../src/ui/field/MoneyField.tsx";
import {SearchField} from "../../../../src/ui/field/SearchField.tsx";
import {dayOf} from "../../../../src/ui/field/days.ts";
import {focusFirstWrong} from "../../../../src/ui/field/focusFirstWrong.ts";
import type {Day} from "../../../../src/ui/field/types.ts";
import {Frame} from "../../../../src/ui/frame/Frame.tsx";
import {PageTop} from "../../../../src/ui/frame/PageTop.tsx";
import {Panel} from "../../../../src/ui/panel/Panel.tsx";
import type {Result} from "../../../../src/ui/result/types.ts";
import type {Example, ExampleTools} from "../Example.ts";
import {InLanguage, type Say} from "../InLanguage.tsx";

/** The parts at work together: a booking in the panel of a page. A Frame fills the page: open it with `example`. */

const [TODAY, ...NEXT] = ["2027-01-02", "2027-01-03", "2027-01-04"].map(day => dayOf(day)!);
const NEAR = [TODAY, ...NEXT];
const FEES = {first: 300, again: 150, free: 0};
type Kind = keyof typeof FEES;
type Person = { id: number; name: string; age: number; mobile: string };

const peopleOf = (say: Say): Person[] => [
    {id: 1, name: say("علي حسن", "Ali Hassan"), age: 29, mobile: "01000000184"},
    {id: 2, name: say("علي محمود", "Ali Mahmoud"), age: 52, mobile: "01000000101"},
    {id: 3, name: say("منى سعيد", "Mona Said"), age: 41, mobile: "01000000102"},
];

const Page = ({say, log, answer}: ExampleTools & { say: Say }) => {
    const [isOpen, setOpen] = useState(true);
    const [text, setText] = useState("");
    const [person, setPerson] = useState<Person | null>(null);
    const [kind, setKind] = useState<Kind | null>(null);
    const [day, setDay] = useState<Day | null>(TODAY);
    const [fee, setFee] = useState<number | null>(null);
    const [isChecked, setChecked] = useState(false);
    const [result, setResult] = useState<Result | null>(null);

    const found = peopleOf(say).filter(({name, mobile}) => `${name} ${mobile}`.toLowerCase().includes(text.trim().toLowerCase()));
    const missing = (isMissing: boolean, ar: string, en: string) => isChecked && isMissing ? say(ar, en) : undefined;
    const book = async () => {
        setChecked(true);
        if (!person || !kind || !day || fee === null) {
            focusFirstWrong();
            return "notDone";
        }
        log(`book ${person.id} ${kind} ${day} ${fee}`);
        const outcome = await answer();
        if (outcome) return outcome;
        setResult({id: Date.now(), kind: "done", text: say(`حُجز موعد ${person.name}`, `${person.name} is booked`)});
        setOpen(false);
    };

    return (
        <Frame
            clinic={{name: say("عيادة النور", "Al Nour Clinic"), letter: say("ن", "N")}}
            destinations={[
                {id: "today", label: say("قائمة اليوم", "Today's list"), icon: List, href: "/today"},
                {id: "patients", label: say("المرضى", "Patients"), icon: Users, href: "/patients"},
            ]}
            current="today"
            onNavigate={href => log(`go ${href}`)}
            person={say("منى", "Mona")}
            onLock={() => log("lock")}
            onReport={() => log("report")}
        >
            <PageTop
                title={say("قائمة اليوم", "Today's list")}
                facts={say("السبت 2 يناير", "Saturday 2 January")}
                actions={<Button onPress={() => { setChecked(false); setOpen(true); return "opened"; }}>{say("حجز جديد", "New booking")}</Button>}
                result={{result, onClose: () => setResult(null)}}
            />
            <ul className="line-between rounded-surface bg-surface shadow-raised">
                {peopleOf(say).map(({id, name, age}) => (
                    <li key={id} className="flex min-h-row-list flex-wrap items-center gap-x-3 px-4 py-1"><bdi>{name}</bdi><span className="text-ink-soft">{age}</span></li>
                ))}
            </ul>
            <Panel
                subject="new"
                open={isOpen}
                onClose={() => setOpen(false)}
                title={say("حجز جديد", "New booking")}
                hasFields
                buttons={<Button kind="main" size="big" wide onPress={book}>{say("احجز الموعد", "Book the visit")}</Button>}
            >
                <div className="flex flex-col gap-6">
                    <SearchField
                        label={say("المريض", "Patient")}
                        text={text}
                        onTextChange={next => { setText(next); setPerson(null); }}
                        results={found}
                        keyOf={({id}) => id}
                        nameOf={({name}) => name}
                        show={({name, age, mobile}) => <span className="flex flex-wrap gap-x-3"><bdi>{name}</bdi><span className="text-ink-soft">{age} · <bdi dir="ltr">{mobile}</bdi></span></span>}
                        onChoose={chosen => { setPerson(chosen); setText(chosen.name); }}
                        nothingFound={say(`لا يوجد مريض باسم «${text}»`, `No patient called “${text}”`)}
                        error={missing(!person, "اختر المريض من النتائج.", "Choose the patient from the results.")}
                    />
                    <ChoiceField<Kind>
                        label={say("نوع الكشف", "Kind of visit")}
                        options={[
                            {value: "first", label: say("كشف", "First visit")},
                            {value: "again", label: say("إعادة", "Follow-up")},
                            {value: "free", label: say("استشارة", "Question")},
                        ]}
                        value={kind}
                        onChange={next => { setKind(next); setFee(FEES[next]); }}
                        error={missing(!kind, "اختر نوع الكشف.", "Choose the kind of visit.")}
                    />
                    <DateField label={say("اليوم", "Day")} value={day} onChange={setDay} near={NEAR} min={TODAY} today={TODAY} error={missing(!day, "اختر اليوم.", "Choose the day.")}/>
                    <MoneyField label={say("السعر", "Price")} value={fee} onChange={setFee} min={0} error={missing(fee === null, "اكتب السعر.", "Enter the price.")}/>
                </div>
            </Panel>
        </Frame>
    );
};

export const examples: Example[] = [
    {title: "Booking panel", show: tools => <InLanguage>{say => <Page say={say} {...tools}/>}</InLanguage>},
];
