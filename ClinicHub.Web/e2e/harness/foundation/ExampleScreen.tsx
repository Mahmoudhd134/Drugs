import {type ReactNode, useState} from "react";
import {useTranslation} from "react-i18next";
import {AnnouncedLines} from "../../../src/features/foundation/contract/AnnouncedLines.tsx";
import {ConfirmChange} from "../../../src/features/foundation/contract/ConfirmChange.tsx";
import {formatAmount} from "../../../src/features/foundation/contract/formatAmount.ts";
import {LeftOpen} from "../../../src/features/foundation/contract/LeftOpen.tsx";
import type {ReadPlace, SetupLineState} from "../../../src/features/foundation/contract/places.ts";
import {ReadyMessage} from "../../../src/features/foundation/contract/ReadyMessage.tsx";
import {SavedMark} from "../../../src/features/foundation/contract/SavedMark.tsx";
import {StartFrom} from "../../../src/features/foundation/contract/StartFrom.tsx";
import {useSaveItself} from "../../../src/features/foundation/contract/useSaveItself.ts";
import {useLanguage} from "../../../src/hooks/useLanguage.ts";
import {Button} from "../../../src/ui/button/Button.tsx";
import {TextField} from "../../../src/ui/field/TextField.tsx";
import {MainButton} from "../../../src/ui/frame/MainButton.tsx";
import {PageTop} from "../../../src/ui/frame/PageTop.tsx";
import {Words} from "../../../src/ui/text/Words.tsx";
import type {Done} from "../../../src/ui/types.ts";

const params = new URLSearchParams(window.location.search);
/** `save=fail`: every save fails; `once`: only the first; `unknown`: no save gets an answer. */
let failures = params.get("save") === "once" ? 1 : params.has("save") ? Infinity : 0;
const save = () => new Promise<Done>(done => window.setTimeout(() => done(failures-- > 0 ? params.get("save") === "unknown" ? "unknown" : "notDone" : undefined), 300));

/** An example screen: what is announced, then each shared answer once. `left`: how many things stay open; `work`: it is one piece of work, with its main button. */
export const ExampleScreen = ({createReader}: { createReader: () => ReadPlace<SetupLineState> }) => {
    const {t} = useTranslation();
    const {language} = useLanguage();
    const say = (ar: string, en: string) => language === "ar" ? ar : en;
    const [read] = useState(createReader);
    const [price, setPrice] = useState(300);
    const [isAsking, setIsAsking] = useState(false);
    const [note, setNote] = useState("");
    const [started, setStarted] = useState(0);
    const [opened, setOpened] = useState<string>();
    const {state, change, tryAgain} = useSaveItself(save);
    const left = Array.from({length: Number(params.get("left") ?? 2)}, (_, index) => {
        const text = say(`نموذج لم يكتمل: ${index + 1}`, `Unfinished form: ${index + 1}`);
        return {id: String(index), text, act: {label: say("أكمل", "Continue"), onPress: () => setOpened(text)}};
    });

    return (
        <>
            <PageTop title={say("شاشة المثال", "Example screen")}/>
            <div className="mx-auto flex w-full max-w-form flex-col gap-8">
                <LeftOpen items={left}/>
                {opened && <p data-testid="opened"><Words>{opened}</Words></p>}
                <AnnouncedLines
                    heading={say("ما تقوله الأجزاء", "What the parts say")}
                    read={read}
                    show={({state: said}) => t(said.key, {...said.values})}
                />
                <Block title={say("سعر الكشف", "Visit price")}>
                    <p data-testid="price"><Words>{formatAmount(price)}</Words></p>
                    <Button onPress={() => { setIsAsking(true); return "opened"; }}>{say("غيّر السعر", "Change the price")}</Button>
                    <ConfirmChange
                        open={isAsking}
                        onClose={() => setIsAsking(false)}
                        title={say("تغيير سعر الكشف؟", "Change the visit price?")}
                        from={formatAmount(price)}
                        to={formatAmount(350)}
                        act={{label: say("غيّر السعر الآن", "Change the price now"), onPress: async () => {
                            const outcome = await save();
                            if (!outcome) setPrice(350);
                            return outcome;
                        }}}
                    />
                </Block>
                <Block title={say("ملاحظات", "Notes")}>
                    <TextField label={say("ملاحظة", "Note")} long value={note} onChange={value => { setNote(value); change(value); }}/>
                    <SavedMark state={state} tryAgain={tryAgain}/>
                </Block>
                <Block title={say("نموذج جديد", "New form")}>
                    <StartFrom onStartEmpty={() => setStarted(count => count + 1)}/>
                    <p data-testid="started">{started}</p>
                </Block>
                <Block title={say("رسالة جاهزة", "Ready message")}>
                    <ReadyMessage text={say("موعدك غدًا 6:30 م.\nعيادة النور، 0100 000 0184", "Your appointment is tomorrow at 6:30 PM.\nEl Nour Clinic, 0100 000 0184")}/>
                </Block>
            </div>
            {params.has("work") && <MainButton onPress={save}>{say("أنهِ المثال", "Finish the example")}</MainButton>}
        </>
    );
};

const Block = ({title, children}: { title: string; children: ReactNode }) => (
    <section aria-label={title} className="flex flex-col items-start gap-3 rounded-surface bg-surface p-4 shadow-raised">
        <h2 className="text-section font-strong"><Words>{title}</Words></h2>
        {children}
    </section>
);
