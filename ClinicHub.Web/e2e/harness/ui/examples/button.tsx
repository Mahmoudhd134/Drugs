import {useState} from "react";
import {Bell, CalendarPlus, Printer, Search, X} from "lucide-react";
import {Button} from "../../../../src/ui/button/Button.tsx";
import {IconButton} from "../../../../src/ui/button/IconButton.tsx";
import {PressGuard} from "../../../../src/ui/button/PressGuard.tsx";
import {OfflineContext} from "../../../../src/ui/root/offline.ts";
import type {Example, ExampleTools} from "../Example.ts";
import {InLanguage, type Say} from "../InLanguage.tsx";

const PEOPLE = [["علي حسن", "Ali Hassan"], ["منى سعيد", "Mona Said"], ["كريم فؤاد", "Karim Fouad"], ["هدى سالم", "Hoda Salem"]] as const;

/** Whoever is sent in leaves the list, so the next line takes the place. */
const Queue = ({say, log, answer, hasDetails}: ExampleTools & { say: Say; hasDetails?: boolean }) => {
    const [open, setOpen] = useState<number | null>(null);
    const [gone, setGone] = useState<number[]>([]);
    return (
        <PressGuard>
            <ul className="line-between rounded-surface bg-surface shadow-raised">
                {PEOPLE.map(([ar, en], index) => ({name: say(ar, en), number: index + 1})).filter(({number}) => !gone.includes(number)).map(({name, number}) => (
                    <li key={number} data-line className="flex min-h-row-list items-center justify-between gap-3 px-4 py-1">
                        <span className="flex-1">{number} · <bdi>{name}</bdi>{open === number && <span className="block text-support text-ink-soft">{say("كشف، 6:30 م", "First visit, 6:30 PM")}</span>}</span>
                        {hasDetails && (
                            <Button
                                size="line" kind="quiet" name={say(`تفاصيل ${name}`, `Details of ${name}`)}
                                onPress={() => {
                                    log(`details ${number}`);
                                    setOpen(number);
                                    return "opened";
                                }}
                            >
                                {say("تفاصيل", "Details")}
                            </Button>
                        )}
                        <Button
                            size="line"
                            name={say(`أدخل ${name}، رقم ${number}`, `Send in ${name}, number ${number}`)}
                            onPress={async () => {
                                log(`send in ${number}`);
                                const outcome = await answer();
                                if (!outcome) setGone(before => [...before, number]);
                                return outcome;
                            }}
                        >
                            {say("أدخل", "Send in")}
                        </Button>
                    </li>
                ))}
            </ul>
        </PressGuard>
    );
};

export const examples: Example[] = [
    {
        title: "Kinds",
        show: ({log}) => <InLanguage>{say => (
            <div className="flex flex-wrap gap-3">
                <Button kind="main" onPress={() => log("main")}>{say("احجز لعلي حسن", "Book for Ali Hassan")}</Button>
                <Button kind="money" onPress={() => log("money")}>{say("حصّل 150 ج نقدًا", "Take EGP 150 in cash")}</Button>
                <Button onPress={() => log("normal")}>{say("عدّل الموعد", "Change the time")}</Button>
                <Button kind="quiet" onPress={() => log("quiet")}>{say("ليس الآن", "Not now")}</Button>
                <Button kind="danger" onPress={() => log("danger")}>{say("أوقف الدخول", "Stop access")}</Button>
                <Button kind="danger" filled onPress={() => log("danger filled")}>{say("أوقف دخول منى", "Stop Mona's access")}</Button>
            </div>
        )}</InLanguage>,
    },
    {
        title: "Sizes",
        show: ({log}) => <InLanguage>{say => (
            <div className="flex flex-wrap items-center gap-3">
                <Button size="line" onPress={() => log("line")}>{say("وصل", "Mark as arrived")}</Button>
                <Button onPress={() => log("normal")}>{say("حجز جديد", "New booking")}</Button>
                <Button size="big" kind="main" onPress={() => log("big")}>{say("احجز الموعد", "Book the time")}</Button>
            </div>
        )}</InLanguage>,
    },
    {
        title: "With an icon",
        show: ({log, answer}) => <InLanguage>{say => (
            <div className="flex flex-wrap gap-3">
                <Button icon={CalendarPlus} onPress={() => log("book")}>{say("حجز جديد", "New booking")}</Button>
                <Button icon={Printer} kind="quiet" onPress={() => { log("print"); return answer(); }}>{say("اطبع القائمة", "Print the list")}</Button>
            </div>
        )}</InLanguage>,
    },
    {
        title: "Working",
        show: ({log, answer}) => <InLanguage>{say => (
            <div className="flex flex-wrap items-center gap-3">
                <Button kind="main" onPress={() => { log("save"); return answer(); }}>{say("احفظ السعر", "Save the price")}</Button>
                <Button size="line" onPress={() => { log("arrived"); return answer(); }}>{say("وصل", "Mark as arrived")}</Button>
                <Button size="big" kind="main" onPress={() => { log("book"); return answer(); }}>{say("احجز الموعد", "Book the time")}</Button>
            </div>
        )}</InLanguage>,
    },
    {
        title: "Working from outside",
        show: ({log}) => <InLanguage>{say => (
            <Button working onPress={() => log("outside")}>{say("احسب المتأثرين", "Count who is affected")}</Button>
        )}</InLanguage>,
    },
    {
        title: "Disabled",
        show: ({log}) => <InLanguage>{say => (
            <div className="flex flex-col items-start gap-3">
                <Button kind="main" disabledReason={say("لم يتغير شيء", "Nothing has changed")} onPress={() => log("disabled")}>{say("احفظ السعر", "Save the price")}</Button>
                <Button disabledReason={say("نحسب من سيتأثر…", "Counting who is affected…")} onPress={() => log("disabled")}>{say("أوقف الخدمة", "Stop the service")}</Button>
            </div>
        )}</InLanguage>,
    },
    {
        title: "Records, offline",
        show: ({log}) => <InLanguage>{say => (
            <OfflineContext value>
                <div className="flex flex-col items-start gap-3">
                    <Button kind="main" records onPress={() => log("recorded")}>{say("احفظ السعر", "Save the price")}</Button>
                    <Button size="line" records onPress={() => log("recorded")}>{say("وصل", "Mark as arrived")}</Button>
                    <Button onPress={() => log("opened")}>{say("افتح الملف", "Open the file")}</Button>
                </div>
            </OfflineContext>
        )}</InLanguage>,
    },
    {
        title: "Name for a line",
        show: ({log}) => <InLanguage>{say => (
            <Button size="line" name={say("أدخل علي حسن، رقم 5", "Send in Ali Hassan, number 5")} onPress={() => log("send in")}>{say("أدخل", "Send in")}</Button>
        )}</InLanguage>,
    },
    {
        title: "Wide",
        show: ({log}) => <InLanguage>{say => (
            <div className="max-w-panel"><Button wide size="big" kind="main" onPress={() => log("wide")}>{say("احجز الموعد", "Book the time")}</Button></div>
        )}</InLanguage>,
    },
    {
        title: "Long text",
        show: ({log, answer}) => <InLanguage>{say => (
            <div className="flex max-w-field-short flex-col items-start gap-3">
                <Button kind="main" onPress={() => { log("long"); return answer(); }}>{say("أنهِ مريم وأدخل عبد الرحمن", "Finish Mariam and send in Abdelrahman")}</Button>
                <Button icon={CalendarPlus} onPress={() => log("long icon")}>{say("احجز المتابعة لعبد الرحمن", "Book Abdelrahman's follow-up")}</Button>
            </div>
        )}</InLanguage>,
    },
    {
        title: "Icon buttons",
        show: ({log, answer}) => <InLanguage>{say => (
            <div className="flex flex-wrap items-center gap-3">
                <IconButton size="line" icon={X} name={say("إغلاق", "Close")} onPress={() => log("close")}/>
                <IconButton icon={Search} name={say("ابحث", "Search")} onPress={() => log("search")}/>
                <IconButton size="big" icon={Bell} name={say("التنبيهات", "Notifications")} onPress={() => { log("bell"); return answer(); }}/>
            </div>
        )}</InLanguage>,
    },
    {title: "Press guard", show: tools => <InLanguage>{say => <Queue say={say} {...tools}/>}</InLanguage>},
    {title: "Press guard, with details", show: tools => <InLanguage>{say => <Queue hasDetails say={say} {...tools}/>}</InLanguage>},
];
