import {Strips} from "../../../../src/ui/strip/Strips.tsx";
import type {ExampleTools} from "../Example.ts";
import {PEOPLE} from "./people.ts";

export const SevenWaiting = ({log}: ExampleTools) => (
    <Strips rest={count => `${count} آخرون ينتظرون إجراءً`} onOpenRest={() => log("rest")}
            items={PEOPLE.slice(0, 7).map(name => ({
                id: name, text: `حجز لم يكتمل من مساء أمس وينتظر تأكيد اليوم والساعة: ${name}`,
                act: {label: "أكمل الحجز", onPress: () => log(`item ${name}`)},
            }))}/>
);
