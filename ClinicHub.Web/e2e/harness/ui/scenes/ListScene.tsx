import {useState} from "react";
import {List as ListIcon, Users} from "lucide-react";
import {Frame} from "../../../../src/ui/frame/Frame.tsx";
import {PageTop} from "../../../../src/ui/frame/PageTop.tsx";
import {Line} from "../../../../src/ui/list/Line.tsx";
import {List} from "../../../../src/ui/list/List.tsx";
import {StateMark} from "../../../../src/ui/mark/StateMark.tsx";
import {ReturnStrip} from "../../../../src/ui/strip/ReturnStrip.tsx";
import type {Outcome} from "../../../../src/ui/types.ts";
import type {ExampleTools} from "../Example.ts";
import {InLanguage, type Say} from "../InLanguage.tsx";
import {useStage} from "./useStage.ts";

/** The third has a name of five words, the fourth goes ahead of the order. */
const patientsOf = (say: Say) => [
    [say("علي حسن", "Ali Hassan"), 34], [say("منى", "Mona"), 7], [say("محمود إبراهيم مصطفى الشافعي الأنصاري", "Abdelrahman Mahmoud Abdelaziz Ibrahim Elshafei"), 61],
    [say("كريم عادل", "Karim Adel"), 19], [say("هدى سمير", "Hoda Samir"), 45], [say("نعمة فتحي", "Neama Fathy"), 70], [say("ياسر فؤاد", "Yasser Fouad"), 28],
    [say("ليلى أحمد", "Laila Ahmed"), 3], [say("عمر خالد", "Omar Khaled"), 52], [say("دينا رضا", "Dina Reda"), 31], [say("سمير نبيل", "Samir Nabil"), 66],
    [say("رانيا كمال", "Rania Kamal"), 40], [say("طارق سعيد", "Tarek Saeed"), 25], [say("مريم جمال", "Mariam Gamal"), 12], [say("حسام علي", "Hossam Ali"), 58],
].map(([name, age], index) => ({name: String(name), age: Number(age), number: index + 1}));

/**
 * The reception's list in a whole page, with its strip and its line of facts. The page puts no guard round it. An act takes its
 * line away with its answer, or only opens something. `leads`: the names are links. `open`, told from outside: whose panel is open.
 */
const Patients = ({say, log, answer, opens, leads}: ExampleTools & { say: Say; opens: boolean; leads: boolean }) => {
    const [stage] = useStage<{ open: number | null }>({open: null});
    const [gone, setGone] = useState<number[]>([]);
    const enter = async (number: number): Promise<Outcome> => {
        log(`enter ${number}`);
        if (opens) return "opened";
        const outcome = await answer();
        if (!outcome) setGone(now => [...now, number]);
        return outcome;
    };
    return (
        <Frame clinic={{name: say("عيادة النور", "Al Nour Clinic"), letter: say("ن", "N")}} current="today" onNavigate={log} person={say("سلمى", "Salma")}
               destinations={[{id: "today", label: say("اليوم", "Today"), icon: ListIcon, href: "?today"}, {id: "patients", label: say("المرضى", "Patients"), icon: Users, href: "?patients"}]}>
            <PageTop title={say("مرضى اليوم", "Today's patients")} facts={say("فترة د. هدى حتى 10 م", "Dr. Hoda's hours, until 10 PM")}/>
            <ReturnStrip items={[{id: "1", text: say("حجز لم يكتمل: سارة", "Unfinished booking: Sara")}]} rest={String} onOpenRest={() => log("rest")}/>
            <List label={say("مرضى اليوم", "Today's patients")}>
                {patientsOf(say).filter(({number}) => !gone.includes(number)).map(({name, age, number}) => (
                    <Line
                        key={number} id={number} name={name} mark={<span data-testid="number">{number}</span>} facts={[<span key="age" data-testid="age">{say(`${age} سنة`, `${age} years`)}</span>]}
                        state={<span data-testid="state"><StateMark>{number % 2 ? say("وصل 6:10 م", "Arrived 6:10 PM") : say("لم يصل", "Not here")}</StateMark></span>}
                        reason={number === 4 ? say("حالة مستعجلة", "Urgent") : undefined}
                        act={{label: say("أدخل", "Send in"), name: say(`أدخل ${name}`, `Send in ${name}`), onPress: () => enter(number)}}
                        open={leads ? {href: `?patient=${number}`, onNavigate: href => log(`go ${href}`)} : {onPress: () => {
                            log(`open ${number}`);
                            return "opened";
                        }}}
                        isOpen={stage.open === number}
                    />
                ))}
            </List>
        </Frame>
    );
};

export const ListScene = ({opens = false, leads = false, ...tools}: ExampleTools & { opens?: boolean; leads?: boolean }) =>
    <InLanguage>{say => <Patients say={say} opens={opens} leads={leads} {...tools}/>}</InLanguage>;
