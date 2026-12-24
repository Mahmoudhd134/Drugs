import {useEffect, useState} from "react";
import {CalendarDays, Flag, List, Settings2, ShieldCheck, Stethoscope, Users, Wallet} from "lucide-react";
import {Button} from "../../../../src/ui/button/Button.tsx";
import {CalledLine} from "../../../../src/ui/call/CalledLine.tsx";
import type {DoctorCallProps} from "../../../../src/ui/call/types.ts";
import {TextField} from "../../../../src/ui/field/TextField.tsx";
import {BarSearch} from "../../../../src/ui/frame/BarSearch.tsx";
import {Frame} from "../../../../src/ui/frame/Frame.tsx";
import {MainButton} from "../../../../src/ui/frame/MainButton.tsx";
import {PageTop} from "../../../../src/ui/frame/PageTop.tsx";
import type {FrameProps} from "../../../../src/ui/frame/types.ts";
import {Menu} from "../../../../src/ui/menu/Menu.tsx";
import {Panel} from "../../../../src/ui/panel/Panel.tsx";
import type {Result} from "../../../../src/ui/result/types.ts";
import {ReturnStrip} from "../../../../src/ui/strip/ReturnStrip.tsx";
import type {Example, ExampleTools} from "../Example.ts";
import {InLanguage, type Say} from "../InLanguage.tsx";

/** A Frame fills the page: open one at a time, with `example` in the address. */
type Options = {
    many?: boolean;
    /** Five destinations. */
    five?: boolean;
    long?: boolean;
    called?: boolean;
    /** The first answer about a call takes a moment. */
    asked?: boolean;
    more?: number;
    count?: number;
    offline?: boolean;
    left?: boolean;
    result?: Result["kind"];
    panel?: boolean;
    fields?: boolean;
    opened?: boolean;
    work?: boolean;
    short?: boolean;
    noSearch?: boolean;
    logo?: string;
};

const LOGO = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 8 8'%3E%3Cpath d='M3 1h2v2h2v2H5v2H3V5H1V3h2z' fill='teal'/%3E%3C/svg%3E";

const people = (say: Say) => [
    {id: 1, name: say("علي حسن", "Ali Hassan"), age: 29}, {id: 2, name: say("منى سعيد", "Mona Said"), age: 41},
    {id: 3, name: say("كريم فؤاد", "Karim Fouad"), age: 8}, {id: 4, name: say("هدى سالم", "Hoda Salem"), age: 63},
    {id: 5, name: say("عبد الرحمن محمد عبد العزيز إبراهيم السيد", "Abdelrahman Mohamed Abdelaziz Ibrahim Elsayed"), age: 35},
];

const Page = ({say, log, answer, ...options}: ExampleTools & Options & { say: Say }) => {
    const [current, setCurrent] = useState("today");
    const [text, setText] = useState("");
    const [note, setNote] = useState("");
    const [called, setCalled] = useState(Boolean(options.called));
    const [isAsked, setIsAsked] = useState(Boolean(options.asked));
    useEffect(() => {
        const timer = window.setTimeout(() => setIsAsked(false), 1500);
        return () => window.clearTimeout(timer);
    }, []);
    const [open, setOpen] = useState<number | null>(options.panel ? 1 : null);
    const [result, setResult] = useState<Result | null>(options.result ? {
        id: 1, kind: options.result,
        text: options.result === "done" ? say("وصل علي حسن", "Ali Hassan arrived")
            : options.result === "failed" ? say("لم يُحفظ. حاول مرة أخرى.", "Not saved. Try again.")
                : say("لا نعرف هل حُفظ السعر. تأكد قبل أن تكرر.", "We don't know if the price was saved. Check before you repeat."),
        number: options.result === "done" ? 7 : undefined,
        act: options.result === "failed" ? undefined : {onPress: () => { log("result act"); return answer(); }},
    } : null);

    const all = people(say);
    const patient = all.find(({id}) => id === open);
    const destinations: FrameProps["destinations"] = [
        {id: "today", label: say("قائمة اليوم", "Today's list"), icon: List, href: "/today"},
        {id: "patients", label: say("المرضى", "Patients"), icon: Users, href: "/patients"},
        {id: "setup", label: say("إعداد العيادة", "Clinic setup"), icon: Settings2, href: "/setup"},
        ...options.many || options.five ? [
            {id: "calendar", label: say("المواعيد", "Calendar"), icon: CalendarDays, href: "/calendar"},
            {id: "money", label: say("الحسابات", "Money"), icon: Wallet, href: "/money"},
        ] : [],
        ...options.many ? [
            {id: "access", label: say("الصلاحيات", "Access"), icon: ShieldCheck, href: "/access"},
        ] : [],
    ];
    const call: DoctorCallProps = {
        call: called ? {id: 5, number: 5, name: options.long ? all[4].name : all[1].name, doctor: say("د. أحمد", "Dr. Ahmed")} : null,
        more: options.more,
        act: {label: say("أدخل علي", "Send Ali in"), onPress: () => { log("send in"); setCalled(false); }},
        onNoReply: () => { log("no reply"); setCalled(false); },
    };
    const back = {children: say("المرضى", "Patients"), href: "/patients", onNavigate: (href: string) => log(`go ${href}`)};
    const shared = {
        actions: (
            <>
                <Button onPress={() => log("book")}>{say("حجز جديد", "New booking")}</Button>
                <Menu items={[{id: "report", label: say("اطبع القائمة", "Print the list"), icon: Flag, onPress: () => log("print")}]}/>
            </>
        ),
        result: {result, onClose: () => { log("close result"); setResult(null); }},
    };

    return (
        <Frame
            clinic={{
                name: options.long ? say("مركز النور لطب الأطفال والجلدية", "El Nour Center for Children and Skin") : say("عيادة النور", "El Nour Clinic"),
                letter: say("ن", "N"),
                logo: options.logo ? {url: options.logo} : undefined,
            }}
            destinations={destinations}
            current={current}
            onNavigate={href => { log(`go ${href}`); setCurrent(href.slice(1)); }}
            search={options.noSearch ? undefined : (
                <BarSearch
                    label={say("الاسم أو الموبايل أو رقم الملف", "Name, mobile or file number")}
                    text={text}
                    onTextChange={setText}
                    results={all.filter(({name}) => name.includes(text))}
                    keyOf={({id}) => id}
                    nameOf={({name}) => name}
                    show={({name, age}) => <><bdi className="font-strong">{name}</bdi> · {age}</>}
                    onChoose={({id}) => { log(`choose ${id}`); setText(""); setOpen(id); }}
                    nothingFound={say("لا أحد بهذا الاسم", "Nobody by this name")}
                />
            )}
            bell={{count: options.count ?? 3, onPress: () => log("bell")}}
            person={options.long ? say("د. منى عبد العزيز", "Dr. Mona Abdelaziz") : say("منى", "Mona")}
            onLock={() => log("lock")}
            onReport={() => log("report")}
            call={isAsked ? "loading" : call}
            offline={options.offline
                ? say("لا يوجد إنترنت. هذه القائمة كما كانت 8:31 م. ما تضغطه الآن لا يُسجَّل.", "No internet. This list is as it was at 8:31 PM. What you press now isn't recorded.")
                : undefined}
        >
            {options.opened ? <PageTop back={back} result={shared.result}/>
                : <PageTop title={destinations.find(({id}) => id === current)?.label ?? ""} facts={say("الخميس 24 ديسمبر", "Thursday 24 December")} {...shared}/>}
            <div className="mt-2 flex flex-col gap-4 rounded-surface bg-surface p-4">
                <TextField label={say("ملاحظة اليوم", "Today's note")} value={note} onChange={setNote}/>
                <div className="flex flex-wrap gap-2">
                    <Button onPress={() => setCalled(true)}>{say("الدكتور يطلب", "The doctor calls")}</Button>
                    <Button onPress={() => { window.setTimeout(() => setCalled(true), 1500); }}>{say("الدكتور يطلب بعد قليل", "The doctor calls soon")}</Button>
                </div>
                <ul className="line-between">
                    {Array.from({length: options.short ? 2 : 40}, (_, index) => {
                        const {id, name, age} = all[index % all.length];
                        return (
                            <li key={index}>
                                <CalledLine called={called && index === 1}>
                                    <div data-line className="flex min-h-row-list items-center gap-3 py-1">
                                        <span className="tabular min-w-tile text-center font-number">{index + 1}</span>
                                        <button type="button" onClick={() => setOpen(id)} className="focus-ring min-h-target min-w-0 flex-1 rounded-mark text-start font-strong wrap-break-word">
                                            <bdi>{name}</bdi>
                                        </button>
                                        <span className="text-ink-soft">{age}</span>
                                    </div>
                                </CalledLine>
                            </li>
                        );
                    })}
                </ul>
                <p className="flex items-center gap-2 text-ink-soft"><Stethoscope className="size-icon" aria-hidden/>{say("آخر القائمة", "The end of the list")}</p>
            </div>
            {options.left && (
                <ReturnStrip
                    items={[
                        {id: "booking", text: say("حجز لم يكتمل: علي حسن", "Unfinished booking: Ali Hassan"), act: {label: say("أكمل", "Continue"), onPress: () => log("continue")}},
                        {id: "visit", text: say("زيارة مفتوحة: منى سعيد", "Open visit: Mona Said"), act: {label: say("ارجع إليها", "Go back"), onPress: () => log("visit")}},
                    ]}
                    rest={count => say(count === 1 ? "واحد آخر ينتظر" : `${count} آخرون ينتظرون`, count === 1 ? "1 other waiting" : `${count} others waiting`)}
                    onOpenRest={() => log("rest")}
                />
            )}
            {options.work && <MainButton records onPress={() => { log("finish"); return answer(); }}>{say("أنهِ الزيارة", "Finish the visit")}</MainButton>}
            <Panel
                open={open !== null}
                onClose={() => { log("close panel"); setOpen(null); }}
                subject={open ?? 0}
                title={patient?.name ?? ""}
                hasFields={options.fields}
                buttons={(
                    <Button
                        kind="main"
                        records
                        onPress={() => {
                            log("arrived");
                            setResult({id: Date.now(), kind: "done", number: 7, text: say("وصل المريض", "The patient arrived"), act: {onPress: () => setResult(null)}});
                        }}
                    >
                        {say("سجّل الوصول", "Mark as arrived")}
                    </Button>
                )}
            >
                <div className="flex flex-col gap-4">
                    {options.fields && <TextField label={say("ملاحظة", "Note")} value={note} onChange={setNote}/>}
                    {Array.from({length: options.short ? 1 : 25}, (_, index) => <p key={index}>{say(`زيارة ${index + 1}: كشف`, `Visit ${index + 1}: seen`)}</p>)}
                </div>
            </Panel>
        </Frame>
    );
};

const page = (title: string, options: Options = {}): Example => ({title, show: tools => <InLanguage>{say => <Page say={say} {...tools} {...options}/>}</InLanguage>});

export const examples: Example[] = [
    page("Rest"),
    page("Short page", {short: true}),
    page("Many destinations", {many: true}),
    page("Five destinations", {five: true}),
    page("Five destinations, called", {five: true, called: true}),
    page("Long text", {long: true, many: true, called: true, count: 120, more: 1}),
    page("Nothing waits", {count: 0}),
    page("Many wait", {count: 120}),
    page("Logo", {logo: LOGO}),
    page("Logo that fails", {logo: "data:image/png;base64,AAAA"}),
    page("No search", {noSearch: true}),
    page("Called", {called: true}),
    page("Call still loading", {asked: true, called: true}),
    page("No call after loading", {asked: true}),
    page("Called, short page", {called: true, short: true}),
    page("Two calls", {called: true, more: 1}),
    page("Offline", {offline: true}),
    page("Left open", {left: true}),
    page("Offline and left open", {offline: true, left: true}),
    page("Result", {result: "done"}),
    page("Result that failed", {result: "failed"}),
    page("Result unknown", {result: "unknown"}),
    page("Result with a call", {result: "done", called: true}),
    page("Panel", {panel: true}),
    page("Panel with fields", {panel: true, fields: true}),
    page("Panel with a result", {panel: true, result: "done"}),
    page("Panel with a call", {panel: true, called: true}),
    page("Opened from another page", {opened: true}),
    page("Opened from another page, with a result", {opened: true, result: "unknown"}),
    page("One piece of work", {opened: true, work: true}),
    page("One piece of work, offline and left open", {opened: true, work: true, offline: true, left: true}),
];
