import {useState} from "react";
import {EmptyBlock} from "../../../../src/ui/block/EmptyBlock.tsx";
import {ErrorBlock} from "../../../../src/ui/block/ErrorBlock.tsx";
import {Line} from "../../../../src/ui/list/Line.tsx";
import {List} from "../../../../src/ui/list/List.tsx";
import type {Example, ExampleTools} from "../Example.ts";
import {InLanguage, type Say} from "../InLanguage.tsx";

/** It comes back when it is asked again, unless the address says otherwise. */
const ComesBack = ({say, answer}: ExampleTools & { say: Say }) => {
    const [isBack, setIsBack] = useState(false);
    return (
        <section aria-labelledby="services" className="flex flex-col gap-3">
            <h2 id="services" tabIndex={-1} className="text-section font-strong outline-none">{say("الخدمات", "Services")}</h2>
            {isBack ? <List label={say("الخدمات", "Services")}><Line id={1} name={say("كشف", "Visit")}/></List> : (
                <ErrorBlock onTryAgain={async () => {
                    const outcome = await answer();
                    if (!outcome) setIsBack(true);
                    return outcome;
                }}/>
            )}
        </section>
    );
};

export const examples: Example[] = [
    {title: "First time", show: ({log}) => <InLanguage>{say => (
        <EmptyBlock kind="first" text={say("لا خدمات بعد.", "No services yet.")} act={{label: say("أضف خدمة", "Add a service"), onPress: () => log("add")}}/>
    )}</InLanguage>},
    {title: "First time, may not start it", show: () => <InLanguage>{say => (
        <EmptyBlock kind="first" text={say("لا خدمات بعد. اطلب من مالك العيادة أن يضيفها.", "No services yet. Ask the clinic's owner to add them.")}/>
    )}</InLanguage>},
    {title: "Nothing found", show: ({log}) => <InLanguage>{say => (
        <EmptyBlock kind="nothingFound" text={say("لا مريض باسم «Karim Fouadd».", "No patient named “كريم فؤادد”.")} act={{label: say("أضف مريضًا بهذا الاسم", "Add a patient with this name"), onPress: () => log("add")}}/>
    )}</InLanguage>},
    {title: "All done", show: () => <InLanguage>{say => <EmptyBlock kind="allDone" text={say("لا أحد ينتظر.", "Nobody is waiting.")}/>}</InLanguage>},
    {title: "Error", show: ({answer}) => <ErrorBlock onTryAgain={answer}/>},
    {title: "Error in its own words", show: ({answer}) => <InLanguage>{say => <ErrorBlock text={say("لم نستطع عرض مرضى اليوم.", "We couldn't show today's patients.")} onTryAgain={answer}/>}</InLanguage>},
    {title: "Error, then back", show: tools => <InLanguage>{say => <ComesBack {...tools} say={say}/>}</InLanguage>},
    {title: "Error of the page", show: ({answer}) => <ErrorBlock size="page" onTryAgain={answer}/>},
];
