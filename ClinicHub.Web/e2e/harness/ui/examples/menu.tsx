import {CalendarX, Pencil, Phone, Printer, UserCheck} from "lucide-react";
import {Menu} from "../../../../src/ui/menu/Menu.tsx";
import type {MenuItem} from "../../../../src/ui/menu/types.ts";
import {OfflineContext} from "../../../../src/ui/root/offline.ts";
import type {Example, ExampleTools} from "../Example.ts";
import {InLanguage, type Say} from "../InLanguage.tsx";

/** The dangerous one is given first and drawn last. */
const items = (say: Say, {log}: ExampleTools): MenuItem[] => [
    {id: "cancel", label: say("ألغِ الحجز", "Cancel the booking"), icon: CalendarX, danger: true, opensWindow: true, onPress: () => log("cancel")},
    {id: "edit", label: say("غيّر الموعد", "Change the time"), icon: Pencil, opensWindow: true, onPress: () => log("edit")},
    {id: "call", label: say("اتصل بالمريض", "Call the patient"), icon: Phone, onPress: () => log("call")},
    {id: "print", label: say("اطبع الموعد", "Print the time"), icon: Printer, onPress: () => log("print")},
];

export const examples: Example[] = [
    {title: "With words", show: tools => <InLanguage>{say => <div className="flex"><Menu items={items(say, tools)}/></div>}</InLanguage>},
    {title: "Own label", show: tools => <InLanguage>{say => <div className="flex"><Menu label={say("أعمال اليوم", "Today's work")} items={items(say, tools).slice(1)}/></div>}</InLanguage>},
    {title: "On a line", show: tools => <InLanguage>{say => <div className="flex"><Menu of={say("علي حسن", "Ali Hassan")} items={items(say, tools)}/></div>}</InLanguage>},
    {
        title: "At the end side",
        show: tools => <InLanguage>{say => <div className="flex justify-end"><Menu of={say("منى سعيد", "Mona Said")} items={items(say, tools)}/></div>}</InLanguage>,
    },
    {
        title: "Working",
        show: tools => <InLanguage>{say => <div className="flex"><Menu items={[
            {id: "send", label: say("أرسل الموعد للمريض", "Send the time to the patient"), icon: UserCheck, onPress: () => { tools.log("send"); return tools.answer(); }},
            ...items(say, tools),
        ]}/></div>}</InLanguage>,
    },
    {title: "Offline", show: tools => <InLanguage>{say => <OfflineContext value><div className="flex"><Menu items={[
        {id: "arrived", label: say("سجّل الوصول", "Mark as arrived"), icon: UserCheck, records: true, onPress: () => tools.log("arrived")},
        ...items(say, tools),
    ]}/></div></OfflineContext>}</InLanguage>},
    {
        title: "Long text",
        show: tools => <InLanguage>{say => (
            <div className="flex"><Menu
                of={say("عبد الرحمن محمد عبد العزيز إبراهيم السيد", "Abdelrahman Mohamed Abdelaziz Ibrahim Elsayed")}
                items={[
                    {id: "long", label: say("انقل الموعد إلى طبيب آخر في نفس اليوم وأبلغ المريض برسالة", "Move the time to another doctor on the same day and tell the patient in a message"), icon: Pencil, onPress: () => tools.log("long")},
                    ...items(say, tools),
                ]}
            /></div>
        )}</InLanguage>,
    },
    {
        title: "Many items",
        show: tools => <InLanguage>{say => (
            <div className="flex"><Menu
                label={say("كل الأيام", "All days")}
                items={Array.from({length: 24}, (_, index) => ({id: String(index), label: say(`يوم ${index + 1}`, `Day ${index + 1}`), onPress: () => tools.log(`day ${index + 1}`)}))}
            /></div>
        )}</InLanguage>,
    },
];
