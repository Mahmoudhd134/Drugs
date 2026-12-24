import {useState} from "react";
import {Button} from "../../../../src/ui/button/Button.tsx";
import {CalledLine} from "../../../../src/ui/call/CalledLine.tsx";
import {DoctorCall} from "../../../../src/ui/call/DoctorCall.tsx";
import type {Example, ExampleTools} from "../Example.ts";
import {InLanguage, type Say} from "../InLanguage.tsx";

const callOf = (say: Say) => ({id: 1, number: 5, name: say("علي حسن", "Ali Hassan"), doctor: say("د. أحمد", "Dr. Ahmed")});
const longCallOf = (say: Say) => ({
    id: 1, number: 118, name: say("عبد الرحمن محمد عبد العزيز إبراهيم السيد", "Abdelrahman Mohamed Abdelaziz Ibrahim Elsayed"), doctor: say("د. هدى الشافعي", "Dr. Hoda Elshafei"),
});

/** Calls come with a button and leave when they are answered. */
const Calls = ({say, log, answer}: ExampleTools & { say: Say }) => {
    const [calls, setCalls] = useState<{ id: number; number: number; name: string; doctor: string }[]>([]);
    const [count, setCount] = useState(0);
    const names = [say("علي", "Ali"), say("منى", "Mona"), say("كريم", "Karim")];
    const [first] = calls;
    const leave = async (line: string) => {
        log(`${line} ${first?.number}`);
        const outcome = await answer();
        if (!outcome) setCalls(before => before.slice(1));
        return outcome;
    };
    return (
        <div className="flex flex-col items-start gap-3">
            <Button onPress={() => {
                setCount(count + 1);
                setCalls([...calls, {id: count + 1, number: count + 5, name: names[count % 3], doctor: say("د. أحمد", "Dr. Ahmed")}]);
            }}>{say("اطلب التالي", "Call the next")}</Button>
            <div className="w-full">
                <DoctorCall call={first ?? null} more={calls.length - 1} act={{label: say(`أدخل ${first?.name}`, `Send in ${first?.name}`), onPress: () => leave("send in")}} onNoReply={() => leave("no reply")}/>
            </div>
        </div>
    );
};

export const examples: Example[] = [
    {
        title: "Called",
        show: ({log, answer}) => <InLanguage>{say => (
            <DoctorCall call={callOf(say)} act={{label: say("أدخل علي", "Send in Ali"), onPress: () => { log("send in"); return answer(); }}} onNoReply={() => { log("no reply"); return answer(); }}/>
        )}</InLanguage>,
    },
    {
        title: "One more",
        show: ({log, answer}) => <InLanguage>{say => (
            <DoctorCall more={1} call={callOf(say)} act={{label: say("أدخل علي", "Send in Ali"), onPress: () => { log("send in"); return answer(); }}} onNoReply={() => { log("no reply"); return answer(); }}/>
        )}</InLanguage>,
    },
    {
        title: "Long text",
        show: ({log, answer}) => <InLanguage>{say => (
            <DoctorCall more={2} call={longCallOf(say)} act={{label: say("أنهِ مريم وأدخل عبد الرحمن", "Finish Mariam and send in Abdelrahman"), onPress: () => { log("send in"); return answer(); }}} onNoReply={() => { log("no reply"); return answer(); }}/>
        )}</InLanguage>,
    },
    {title: "None", show: ({log}) => <DoctorCall call={null} act={{label: "", onPress: () => log("send in")}} onNoReply={() => log("no reply")}/>},
    {title: "Coming and going", show: tools => <InLanguage>{say => <Calls say={say} {...tools}/>}</InLanguage>},
    {
        title: "Called line",
        show: () => <InLanguage>{say => (
            <div className="line-between rounded-surface bg-surface shadow-raised">
                {[say("علي حسن", "Ali Hassan"), say("منى سعيد", "Mona Said")].map((name, index) => (
                    <CalledLine key={name} called={index === 0}>
                        <div className="flex min-h-row-list items-center gap-3 px-4">{index + 5}<bdi className="font-strong">{name}</bdi></div>
                    </CalledLine>
                ))}
            </div>
        )}</InLanguage>,
    },
];
