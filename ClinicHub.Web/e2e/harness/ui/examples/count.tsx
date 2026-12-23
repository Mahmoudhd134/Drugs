import {Count} from "../../../../src/ui/count/Count.tsx";
import type {Example} from "../Example.ts";
import {InLanguage} from "../InLanguage.tsx";

export const examples: Example[] = [
    {title: "Number first", show: () => <InLanguage>{say => <Count>{say("3 مرضى", "3 patients")}</Count>}</InLanguage>},
    {title: "Number inside", show: () => <InLanguage>{say => <Count>{say("أبلغ 11 مريضًا", "Tell 11 patients")}</Count>}</InLanguage>},
    {title: "Two", show: () => <InLanguage>{say => <Count>{say("بقي لها خطوتان", "2 steps left")}</Count>}</InLanguage>},
    {title: "None", show: () => <InLanguage>{say => <Count>{say("لا حجوزات", "No bookings")}</Count>}</InLanguage>},
    {title: "Thousands", show: () => <InLanguage>{say => <Count>{say("1,240 مريضًا", "1,240 patients")}</Count>}</InLanguage>},
    {
        title: "Long text",
        show: () => <InLanguage>{say => (
            <div className="max-w-field-short"><Count>{say("7 آخرون ينتظرون إجراءً من الاستقبال", "7 others are waiting for the front desk to act")}</Count></div>
        )}</InLanguage>,
    },
];
