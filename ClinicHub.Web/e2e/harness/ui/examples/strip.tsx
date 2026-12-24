import {OfflineStrip} from "../../../../src/ui/strip/OfflineStrip.tsx";
import {Strip} from "../../../../src/ui/strip/Strip.tsx";
import {Strips} from "../../../../src/ui/strip/Strips.tsx";
import type {Example, ExampleTools} from "../Example.ts";
import {InLanguage, type Say} from "../InLanguage.tsx";

const waiting = (say: Say, {log, answer}: ExampleTools) => [
    {id: "booking", text: say("حجز لم يكتمل: علي حسن", "Unfinished booking: Ali Hassan"), act: {label: say("أكمل", "Continue"), onPress: () => log("booking")}},
    {id: "price", text: say("لا نعرف هل حُفظ السعر", "We don't know if the price was saved"), act: {label: say("تأكد الآن", "Check now"), onPress: () => { log("price"); return answer(); }}},
    {id: "visit", text: say("زيارة مفتوحة: منى سعيد", "Open visit: Mona Said"), act: {label: say("ارجع إليها", "Go back"), onPress: () => log("visit")}},
    {id: "patient", text: say("مريض لم يُضف بعد: كريم", "Patient not added yet: Karim"), act: {label: say("أكمل", "Continue"), onPress: () => log("patient")}},
    {id: "note", text: say("ملاحظة لم تُحفظ: هدى سالم", "Unsaved note: Hoda Salem"), act: {label: say("افتحها", "Open it"), onPress: () => log("note")}},
];
/** The noun follows its number. */
const rest = (say: Say) => (count: number) => say(
    count === 1 ? "واحد آخر ينتظر" : count === 2 ? "اثنان آخران ينتظران" : `${count} آخرون ينتظرون`,
    count === 1 ? "1 other waiting" : `${count} others waiting`,
);

export const examples: Example[] = [
    {
        title: "One",
        show: ({log}) => <InLanguage>{say => (
            <Strip act={{label: say("اعرضهم", "Show them"), onPress: () => log("show")}}>{say("3 مرضى ينتظرون ردًا على موعدهم", "3 patients wait for an answer about their time")}</Strip>
        )}</InLanguage>,
    },
    {title: "No button", show: () => <InLanguage>{say => <Strip>{say("د. أحمد يبدأ 6:00 م", "Dr. Ahmed starts at 6:00 PM")}</Strip>}</InLanguage>},
    {
        title: "Long text",
        show: ({log}) => <InLanguage>{say => (
            <Strip act={{label: say("أكمل الحجز", "Continue booking"), onPress: () => log("long")}}>
                {say(
                    "حجز لم يكتمل: عبد الرحمن محمد عبد العزيز إبراهيم السيد، الخميس 24 ديسمبر 6:30 م مع د. هدى",
                    "Unfinished booking: Abdelrahman Mohamed Abdelaziz Ibrahim Elsayed, Thursday 24 December at 6:30 PM with Dr. Hoda",
                )}
            </Strip>
        )}</InLanguage>,
    },
    {title: "Several", show: tools => <InLanguage>{say => <Strips items={waiting(say, tools)} rest={rest(say)} onOpenRest={() => tools.log("rest")}/>}</InLanguage>},
    {title: "Several, two at most", show: tools => <InLanguage>{say => <Strips most={2} items={waiting(say, tools)} rest={rest(say)} onOpenRest={() => tools.log("rest")}/>}</InLanguage>},
    {title: "Several, only one", show: tools => <InLanguage>{say => <Strips items={waiting(say, tools).slice(0, 1)} rest={rest(say)} onOpenRest={() => tools.log("rest")}/>}</InLanguage>},
    {title: "Several, none", show: tools => <InLanguage>{say => <Strips items={[]} rest={rest(say)} onOpenRest={() => tools.log("rest")}/>}</InLanguage>},
    {
        title: "Offline",
        show: () => <InLanguage>{say => (
            <OfflineStrip>{say("لا يوجد إنترنت. هذه القائمة كما كانت 8:31 م. ما تضغطه الآن لا يُسجَّل.", "No internet. This list is as it was at 8:31 PM. What you press now is not recorded.")}</OfflineStrip>
        )}</InLanguage>,
    },
];
