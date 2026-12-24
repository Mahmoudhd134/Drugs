import {useLayoutEffect, useRef, useState} from "react";
import {Switch} from "@base-ui/react/switch";
import {DOUBLE_PRESS} from "../button/guard.ts";
import {StillTrying} from "../button/StillTrying.tsx";
import {WorkingMark} from "../button/WorkingMark.tsx";
import {cx} from "../cx.ts";
import {pressBegan, pressedPlaces} from "../root/everyPress.ts";
import {runPress} from "../root/runPress.ts";
import {ToggleFrame} from "./ToggleFrame.tsx";
import type {SwitchFieldProps} from "./types.ts";

type Subject = SwitchFieldProps["subject"];

export const SwitchField = ({on, onChange, words, records, subject, ...texts}: SwitchFieldProps) => {
    // The state comes a moment later than a second press can
    const busy = useRef(new Set<Subject>());
    const [working, setWorking] = useState<ReadonlySet<Subject>>(busy.current);
    const isWorking = working.has(subject);
    /** The last press: whose it was, and until when a press may still be its second one. */
    const last = useRef<{ of: Subject; until: number }>(undefined);
    const shown = useRef(subject);
    useLayoutEffect(() => {
        shown.current = subject;
    });
    const change = async (next: boolean) => {
        if (busy.current.has(subject)) return;
        if (last.current && last.current.of !== subject && pressBegan() < last.current.until) return;
        const pressed = {of: subject, until: performance.now() + DOUBLE_PRESS};
        last.current = pressed;
        const answer = runPress(() => onChange(next));
        if (!(answer instanceof Promise)) return;
        busy.current.add(subject);
        setWorking(new Set(busy.current));
        const release = pressedPlaces.hold();
        await answer;
        release();
        busy.current.delete(subject);
        setWorking(new Set(busy.current));
        // The page may go on to the next one by this answer. When it went on before, that one's first press is meant
        if (shown.current === subject) pressed.until = performance.now() + DOUBLE_PRESS;
    };
    return (
        <ToggleFrame {...texts} atEnd records={records} isWorking={isWorking} state={words && (on ? words.on : words.off)} mark={isWorking && <><StillTrying/><WorkingMark sizeClassName="size-icon"/></>}>
            {(tied, {isRefusing, tell}) => (
                <Switch.Root checked={on} onCheckedChange={isRefusing ? tell : change} aria-busy={isWorking || undefined} {...tied}
                             className={cx(
                                 "fully-round outlined focus-ring flex h-6 w-10 shrink-0 items-center border-edge bg-sunk px-edge-width transition-colors duration-press aria-invalid:border-danger",
                                 !isRefusing && "data-checked:border-main data-checked:bg-main",
                             )}>
                    <Switch.Thumb className={cx(
                        "fully-round size-5 bg-edge transition-transform duration-press ease-in-place data-checked:translate-x-4 rtl:data-checked:-translate-x-4",
                        !isRefusing && "data-checked:bg-on-main",
                    )}/>
                </Switch.Root>
            )}
        </ToggleFrame>
    );
};
