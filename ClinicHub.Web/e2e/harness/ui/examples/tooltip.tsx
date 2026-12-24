import {Printer, X} from "lucide-react";
import {Tooltip} from "../../../../src/ui/tooltip/Tooltip.tsx";
import type {Example} from "../Example.ts";
import {InLanguage} from "../InLanguage.tsx";

export const examples: Example[] = [
    {
        title: "On an icon button",
        show: ({log}) => <InLanguage>{say => (
            <Tooltip text={say("إغلاق", "Close")}>
                <button type="button" aria-label={say("إغلاق", "Close")} onClick={() => log("close")} className="focus-ring w-fit rounded-control p-3"><X className="size-icon" aria-hidden/></button>
            </Tooltip>
        )}</InLanguage>,
    },
    {
        title: "Long text",
        show: ({log}) => <InLanguage>{say => (
            <Tooltip text={say("اطبع قائمة اليوم لكل الأطباء", "Print today's list for all doctors")}>
                <button type="button" aria-label={say("اطبع قائمة اليوم لكل الأطباء", "Print today's list for all doctors")} onClick={() => log("print")} className="focus-ring w-fit rounded-control p-3"><Printer className="size-icon" aria-hidden/></button>
            </Tooltip>
        )}</InLanguage>,
    },
];
