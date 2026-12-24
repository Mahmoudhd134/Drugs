import {useState} from "react";
import {Button} from "../../../../src/ui/button/Button.tsx";
import {TextField} from "../../../../src/ui/field/TextField.tsx";
import {Window} from "../../../../src/ui/window/Window.tsx";
import type {ExampleTools} from "../Example.ts";

export const WindowScene = ({fields, log, answer}: ExampleTools & { fields: number }) => {
    const [open, setOpen] = useState(false);
    const [texts, setTexts] = useState<Record<number, string>>({});
    const close = () => {
        log("closed");
        setOpen(false);
    };
    return (
        <div className="flex min-h-control-big flex-wrap gap-3 p-4">
            <Button onPress={() => setOpen(true)}>احجز لمنى</Button>
            <Button onPress={() => log("behind")}>زر في الصفحة</Button>
            <Window open={open} onClose={close} title="احجز لمنى؟" typed={Object.values(texts).some(Boolean)}
                    act={{label: "احجز", onPress: async () => {
                        log("booked");
                        await answer();
                        setOpen(false);
                    }}}>
                {Array.from({length: fields}, (_, index) => (
                    <TextField key={index} label={`سؤال ${index + 1}`} value={texts[index] ?? ""}
                               onChange={text => setTexts(now => ({...now, [index]: text}))}/>
                ))}
            </Window>
        </div>
    );
};

/** A window over a page that is full of buttons: whatever lies under its act can be pressed. */
export const WindowOverList = ({log, answer}: ExampleTools) => {
    const [open, setOpen] = useState(false);
    return (
        <div className="flex flex-col">
            <Button wide onPress={() => setOpen(true)}>احجز لمنى</Button>
            {Array.from({length: 24}, (_, index) => <Button key={index} wide onPress={() => log(`line ${index + 1}`)}>{`سطر ${index + 1}`}</Button>)}
            <Window open={open} onClose={() => setOpen(false)} title="احجز لمنى؟" act={{label: "احجز", onPress: async () => {
                log("booked");
                await answer();
                setOpen(false);
            }}}>الخميس 24 ديسمبر، الساعة 6:30 م.</Window>
        </div>
    );
};
