import {Line} from "../../../../src/ui/list/Line.tsx";
import {List} from "../../../../src/ui/list/List.tsx";
import type {Example} from "../Example.ts";
import {InLanguage} from "../InLanguage.tsx";

export const examples: Example[] = [
    {title: "Names", show: () => <InLanguage>{say => (
        <List label={say("المرضى", "Patients")}>
            <Line id={1} name={say("سلمى فاروق", "Salma Farouk")}/>
            <Line id={2} name={say("طارق عادل", "Tarek Adel")}/>
        </List>
    )}</InLanguage>},
];
