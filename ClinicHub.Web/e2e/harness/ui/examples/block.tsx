import {EmptyBlock} from "../../../../src/ui/block/EmptyBlock.tsx";
import {ErrorBlock} from "../../../../src/ui/block/ErrorBlock.tsx";
import type {Example} from "../Example.ts";
import {InLanguage} from "../InLanguage.tsx";

export const examples: Example[] = [
    {title: "First time", show: ({log}) => <InLanguage>{say => (
        <EmptyBlock kind="first" text={say("لا خدمات بعد.", "No services yet.")} act={{label: say("أضف خدمة", "Add a service"), onPress: () => log("add")}}/>
    )}</InLanguage>},
    {title: "Error", show: ({answer}) => <ErrorBlock onTryAgain={answer}/>},
];
