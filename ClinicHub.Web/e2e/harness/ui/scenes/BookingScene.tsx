import {useState} from "react";
import {Users} from "lucide-react";
import {Button} from "../../../../src/ui/button/Button.tsx";
import {ChoiceField} from "../../../../src/ui/field/ChoiceField.tsx";
import {DateField} from "../../../../src/ui/field/DateField.tsx";
import {dayOf} from "../../../../src/ui/field/days.ts";
import {MoneyField} from "../../../../src/ui/field/MoneyField.tsx";
import {SearchField} from "../../../../src/ui/field/SearchField.tsx";
import type {Day} from "../../../../src/ui/field/types.ts";
import {Frame} from "../../../../src/ui/frame/Frame.tsx";
import {PageTop} from "../../../../src/ui/frame/PageTop.tsx";
import {Panel} from "../../../../src/ui/panel/Panel.tsx";
import type {ExampleTools} from "../Example.ts";
import {PEOPLE} from "./people.ts";

const TODAY = dayOf("2026-12-23")!;
const KINDS = [{value: "first", label: "كشف"}, {value: "again", label: "إعادة"}, {value: "advice", label: "استشارة"}] as const;

/** `closes`: the panel goes when the booking is done, as a page would have it. */
export const BookingScene = ({log, answer, closes}: ExampleTools & { closes?: boolean }) => {
    const [open, setOpen] = useState(true);
    const [person, setPerson] = useState("");
    const [kind, setKind] = useState<(typeof KINDS)[number]["value"] | null>(null);
    const [day, setDay] = useState<Day | null>(null);
    const [price, setPrice] = useState<number | null>(null);
    const book = async () => {
        log(`booked ${person}, ${kind}, ${day}, ${price}`);
        await answer();
        log("done");
        if (closes) setOpen(false);
    };
    return (
        <Frame clinic={{name: "عيادة النور", letter: "ن"}} destinations={[{id: "patients", label: "المرضى", icon: Users, href: "?patients"}]}
               current="patients" onNavigate={log} person="سلمى" onLock={() => log("lock")} onReport={() => log("report")}
               bell={{count: 0, onPress: () => log("bell")}}>
            <PageTop title="المرضى"/>
            <Panel open={open} subject="booking" title="حجز جديد" hasFields onClose={() => log("closed")} buttons={<Button kind="main" size="big" wide onPress={book}>احجز</Button>}>
                <SearchField label="المريض" text={person} onTextChange={setPerson} onChoose={setPerson} keyOf={name => name}
                             nameOf={name => name} show={name => name} results={PEOPLE.filter(name => name.includes(person))}/>
                <ChoiceField label="نوع الزيارة" options={KINDS} value={kind} onChange={setKind}/>
                <DateField label="اليوم" near={[TODAY, dayOf("2026-12-24")!]} today={TODAY} min={TODAY} value={day} onChange={setDay}/>
                <MoneyField label="السعر" value={price} onChange={setPrice}/>
            </Panel>
        </Frame>
    );
};
