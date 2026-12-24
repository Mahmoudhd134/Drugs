import {CirclePause, TriangleAlert} from "lucide-react";
import {StateMark} from "../../../../src/ui/mark/StateMark.tsx";
import type {Example} from "../Example.ts";
import {InLanguage} from "../InLanguage.tsx";

export const examples: Example[] = [
    {title: "Plain", show: () => <InLanguage>{say => <StateMark>{say("ينتظر", "Waiting")}</StateMark>}</InLanguage>},
    {title: "Quiet", show: () => <InLanguage>{say => <StateMark tone="quiet" icon={CirclePause}>{say("متوقف", "Stopped")}</StateMark>}</InLanguage>},
    {title: "Paid", show: () => <InLanguage>{say => <StateMark tone="paid">{say("دُفع 300 ج", "EGP 300 paid")}</StateMark>}</InLanguage>},
    {title: "Owed", show: () => <InLanguage>{say => <StateMark tone="owed">{say("عليه 150 ج", "Owes EGP 150")}</StateMark>}</InLanguage>},
    {title: "Danger", show: () => <InLanguage>{say => <StateMark tone="danger" icon={TriangleAlert}>{say("تنبيه مهم", "Important alert")}</StateMark>}</InLanguage>},
    {title: "Caller", show: () => <InLanguage>{say => <StateMark tone="caller">{say("على الهاتف", "On the phone")}</StateMark>}</InLanguage>},
    {
        title: "Long text",
        show: () => <InLanguage>{say => (
            <div className="max-w-field-short"><StateMark tone="quiet" icon={CirclePause}>{say("لا دخول بعد الساعة الثامنة مساءً", "No access after eight in the evening")}</StateMark></div>
        )}</InLanguage>,
    },
];
