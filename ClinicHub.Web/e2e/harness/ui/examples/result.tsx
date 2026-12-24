import {useState} from "react";
import {Button} from "../../../../src/ui/button/Button.tsx";
import {ResultMessage} from "../../../../src/ui/result/ResultMessage.tsx";
import type {Result} from "../../../../src/ui/result/types.ts";
import type {Example, ExampleTools} from "../Example.ts";
import {InLanguage, type Say} from "../InLanguage.tsx";

const Shown = ({result, log}: { result: Result; log: ExampleTools["log"] }) => {
    const [now, setNow] = useState<Result | null>(result);
    return <ResultMessage result={now} onClose={() => { log("close"); setNow(null); }}/>;
};

/** Every press is a new result in the same place. */
const Acts = ({say, log, answer}: ExampleTools & { say: Say }) => {
    const [result, setResult] = useState<Result | null>(null);
    const tell = (next: Omit<Result, "id">) => setResult({id: crypto.randomUUID(), ...next});
    return (
        <div className="flex flex-col items-start gap-3">
            <div className="flex flex-wrap gap-2">
                <Button onPress={() => tell({
                    kind: "done", number: 7, text: say("وصل علي حسن.", "Ali Hassan has arrived."),
                    act: {onPress: async () => {
                        log("undo");
                        const outcome = await answer();
                        if (outcome) return outcome;
                        tell({kind: "done", text: say("علي حسن لم يصل بعد.", "Ali Hassan has not arrived yet.")});
                    }},
                })}>{say("وصل علي", "Ali arrived")}</Button>
                <Button onPress={() => tell({kind: "failed", text: say("لم يُحفظ السعر. حاول مرة أخرى.", "The price was not saved. Try again.")})}>{say("احفظ السعر", "Save the price")}</Button>
            </div>
            <ResultMessage result={result} onClose={() => { log("close"); setResult(null); }}/>
        </div>
    );
};

export const examples: Example[] = [
    {title: "Nothing", show: ({log}) => <ResultMessage result={null} onClose={() => log("close")}/>},
    {
        title: "Done",
        show: ({log, answer}) => <InLanguage>{say => (
            <Shown log={log} result={{id: 1, kind: "done", text: say("السعر الآن 350 ج.", "The price is now EGP 350."), act: {onPress: () => { log("undo"); return answer(); }}}}/>
        )}</InLanguage>,
    },
    {
        title: "Done with a number",
        show: ({log, answer}) => <InLanguage>{say => (
            <Shown log={log} result={{
                id: 1, kind: "done", number: 7, text: say("وصل علي حسن.", "Ali Hassan has arrived."),
                act: {onPress: () => { log("undo"); return answer(); }},
                next: [{label: say("احجز المتابعة", "Book the follow-up"), onPress: () => log("follow-up")}, {label: say("افتح الملف", "Open the file"), onPress: () => log("file")}],
            }}/>
        )}</InLanguage>,
    },
    {
        title: "Failed",
        show: ({log, answer}) => <InLanguage>{say => (
            <Shown log={log} result={{
                id: 1, kind: "failed", text: say("لم يُحفظ السعر. حاول مرة أخرى.", "The price was not saved. Try again."),
                act: {label: say("حاول مرة أخرى", "Try again"), onPress: () => { log("try again"); return answer(); }},
            }}/>
        )}</InLanguage>,
    },
    {
        title: "Unknown",
        show: ({log, answer}) => <InLanguage>{say => (
            <Shown log={log} result={{
                id: 1, kind: "unknown", text: say("لا نعرف هل حُفظ السعر. تأكد قبل أن تكرر.", "We don't know if the price was saved. Check before you repeat it."),
                act: {onPress: () => { log("check"); return answer(); }},
            }}/>
        )}</InLanguage>,
    },
    {
        title: "Long text",
        show: ({log}) => <InLanguage>{say => (
            <Shown log={log} result={{
                id: 1, kind: "done", number: 12,
                text: say(
                    "انتهى كشف مريم عبد السلام محمود الشافعي، وعبد الرحمن محمد عبد العزيز إبراهيم السيد عند الدكتور.",
                    "Mariam Abdelsalam Mahmoud Elshafei's visit has ended, and Abdelrahman Mohamed Abdelaziz Ibrahim Elsayed is with the doctor.",
                ),
                act: {onPress: () => log("undo")},
                next: [{label: say("احجز المتابعة", "Book the follow-up"), onPress: () => log("follow-up")}],
            }}/>
        )}</InLanguage>,
    },
    {title: "One after another", show: tools => <InLanguage>{say => <Acts say={say} {...tools}/>}</InLanguage>},
];
