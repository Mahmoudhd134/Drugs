import {type ReactNode, useState} from "react";
import {Button} from "../../../../src/ui/button/Button.tsx";
import {DateField} from "../../../../src/ui/field/DateField.tsx";
import {dayOf} from "../../../../src/ui/field/days.ts";
import {SelectField} from "../../../../src/ui/field/SelectField.tsx";
import {TextField} from "../../../../src/ui/field/TextField.tsx";
import type {Day} from "../../../../src/ui/field/types.ts";
import {Menu} from "../../../../src/ui/menu/Menu.tsx";
import {Window} from "../../../../src/ui/window/Window.tsx";
import type {WindowProps} from "../../../../src/ui/window/types.ts";
import type {Example, ExampleTools} from "../Example.ts";
import {InLanguage, type Say} from "../InLanguage.tsx";

const TODAY = dayOf("2026-12-24")!;
const TOMORROW = dayOf("2026-12-25")!;

type OpenerProps = {
    tools: ExampleTools;
    label: string;
    window: Omit<WindowProps, "open" | "onClose" | "act"> & { act: Omit<WindowProps["act"], "onPress"> };
    /** What opened it leaves the page with the act. */
    goes?: boolean;
    waits?: boolean;
};

/** The page's side of a window: it opens it, and closes it when the answer came. */
const Opener = ({tools: {log, answer}, label, window: {act, children, ...texts}, goes, waits}: OpenerProps) => {
    const [open, setOpen] = useState(false);
    const [error, setError] = useState<"notDone" | "unknown">();
    const [isGone, setIsGone] = useState(false);
    const press = () => {
        log("act");
        const done = () => {
            log("done");
            setOpen(false);
            setIsGone(Boolean(goes));
        };
        if (!waits) return done();
        setError(undefined);
        return answer().then(outcome => {
            if (!outcome) return done();
            setError(outcome);
            return outcome;
        });
    };
    return (
        <>
            {!isGone && <Button onPress={() => { setOpen(true); return "opened"; }}>{label}</Button>}
            <InLanguage>{say => <Window {...texts} error={error && (error === "notDone" ? say("لم يُحفظ. حاول مرة أخرى.", "Not saved. Try again.") : say("لا نعرف هل حُفظ. تأكد قبل أن تكرر.", "We don't know if it was saved. Check before you repeat it."))} open={open} onClose={() => { log("close"); setOpen(false); }} act={{...act, onPress: press}}>
                {children}
            </Window>}</InLanguage>
        </>
    );
};

const Lines = ({children}: { children: ReactNode }) => <div className="flex flex-col gap-3">{children}</div>;

const stopping = (say: Say) => ({
    title: say("إيقاف دخول منى إلى «عيادة النور»؟", "Stop Mona's access to “El Nour Clinic”?"),
    act: {label: say("أوقف دخول منى", "Stop Mona's access"), danger: true},
    children: (
        <Lines>
            <p>{say("تخرج منى من كل الأجهزة الآن، ولا يمكنها الدخول.", "Mona is signed out of every device now and can't sign in.")}</p>
            <p>{say("كل ما سُجّل باسم منى يبقى. يمكن تشغيل الدخول مرة أخرى.", "Everything recorded under Mona's name stays. Access can be turned on again.")}</p>
        </Lines>
    ),
});

const Fields = ({tools, say}: { tools: ExampleTools; say: Say }) => {
    const [name, setName] = useState("");
    const [mobile, setMobile] = useState("");
    return (
        <Opener
            tools={tools}
            label={say("أضف موظفًا", "Add a member of staff")}
            window={{
                title: say("إضافة موظف", "Add a member of staff"),
                act: {label: say("أضف الموظف", "Add to the staff"), disabledReason: name ? undefined : say("اكتب الاسم أولًا", "Write the name first")},
                typed: Boolean(name || mobile),
                children: (
                    <Lines>
                        <TextField label={say("الاسم", "Name")} value={name} onChange={setName}/>
                        <TextField label={say("الموبايل", "Mobile")} kind="phone" value={mobile} onChange={setMobile}/>
                    </Lines>
                ),
            }}
        />
    );
};

const Openings = ({tools, say}: { tools: ExampleTools; say: Say }) => {
    const [reason, setReason] = useState("");
    const [day, setDay] = useState<Day | null>(null);
    return (
        <Opener
            tools={tools}
            label={say("انقل الحجز", "Move the booking")}
            window={{
                title: say("نقل حجز منى", "Move Mona's booking"),
                act: {label: say("انقل الحجز", "Move the booking")},
                children: (
                    <Lines>
                        <SelectField label={say("السبب", "Reason")} value={reason} onChange={setReason}
                                     options={[{value: "doctor", label: say("اعتذار الدكتور", "The doctor can't come")}, {value: "patient", label: say("طلب المريض", "The patient asked")}]}/>
                        <DateField label={say("اليوم", "Day")} value={day} onChange={setDay} today={TODAY} near={[TODAY, TOMORROW]}/>
                        <Menu items={[{id: "print", label: say("اطبع", "Print"), onPress: () => tools.log("print")}, {id: "copy", label: say("انسخ", "Copy"), onPress: () => tools.log("copy")}]}/>
                    </Lines>
                ),
            }}
        />
    );
};

export const examples: Example[] = [
    {title: "With a list, a day and a menu", show: tools => <InLanguage>{say => <Openings tools={tools} say={say}/>}</InLanguage>},
    {
        title: "Main act",
        show: tools => <InLanguage>{say => (
            <Opener
                tools={tools}
                label={say("غيّر السعر", "Change the price")}
                window={{
                    title: say("تغيير سعر الكشف؟", "Change the price of a visit?"),
                    act: {label: say("غيّر السعر إلى 350 ج", "Change the price to EGP 350")},
                    leave: say("أبقِ 300 ج", "Keep EGP 300"),
                    children: <p>{say("من 300 ج إلى 350 ج، من الآن. الحجوزات السابقة تبقى بسعرها.", "From EGP 300 to EGP 350, from now. Earlier bookings keep their price.")}</p>,
                }}
            />
        )}</InLanguage>,
    },
    {title: "Danger", show: tools => <InLanguage>{say => <Opener tools={tools} label={say("أوقف الدخول", "Stop access")} window={stopping(say)}/>}</InLanguage>},
    {title: "Waits for an answer", show: tools => <InLanguage>{say => <Opener waits tools={tools} label={say("أوقف وانتظر", "Stop and wait")} window={stopping(say)}/>}</InLanguage>},
    {
        title: "For good",
        show: tools => <InLanguage>{say => (
            <Opener
                goes
                tools={tools}
                label={say("احذف حساب كريم", "Delete Karim's account")}
                window={{
                    title: say("حذف حساب كريم؟", "Delete Karim's account?"),
                    act: {label: say("احذف حساب كريم", "Delete Karim's account"), danger: true},
                    forGood: true,
                    children: (
                        <ul className="flex flex-col gap-2">
                            <li>{say("اسم كريم ورقم موبايله", "Karim's name and mobile number")}</li>
                            <li>{say("دعوة واحدة لم تُستعمل", "1 invitation that wasn't used")}</li>
                        </ul>
                    ),
                }}
            />
        )}</InLanguage>,
    },
    {title: "With fields", show: tools => <InLanguage>{say => <Fields tools={tools} say={say}/>}</InLanguage>},
    {
        title: "Long text",
        show: tools => <InLanguage>{say => (
            <Opener
                tools={tools}
                label={say("ألغِ حجوزات اليوم", "Cancel today's bookings")}
                window={{
                    title: say("إلغاء كل حجوزات د. عبد الرحمن محمد عبد العزيز يوم الخميس 24 ديسمبر؟", "Cancel all bookings of Dr. Abdelrahman Mohamed Abdelaziz on Thursday 24 December?"),
                    act: {label: say("ألغِ 30 حجزًا وأبلغ المرضى برسالة", "Cancel 30 bookings and tell the patients in a message"), danger: true},
                    leave: say("اترك الحجوزات كما هي", "Leave the bookings as they are"),
                    children: (
                        <ul className="flex flex-col gap-2">
                            {Array.from({length: 30}, (_, index) => <li key={index}>{say(`حجز ${index + 1}: يصل المريض رسالة بالإلغاء`, `Booking ${index + 1}: the patient gets a message`)}</li>)}
                        </ul>
                    ),
                }}
            />
        )}</InLanguage>,
    },
];
