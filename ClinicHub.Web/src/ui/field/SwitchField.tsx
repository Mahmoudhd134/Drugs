import {useRef, useState} from "react";
import {Switch} from "@base-ui/react/switch";
import {StillTrying} from "../button/StillTrying.tsx";
import {WorkingMark} from "../button/WorkingMark.tsx";
import {cx} from "../cx.ts";
import {pressedPlaces} from "../root/everyPress.ts";
import {runPress} from "../root/runPress.ts";
import {ToggleFrame} from "./ToggleFrame.tsx";
import type {SwitchFieldProps} from "./types.ts";

export const SwitchField = ({on, onChange, words, records, ...texts}: SwitchFieldProps) => {
    // The state comes a moment later than a second press can
    const isBusy = useRef(false);
    const [isWorking, setIsWorking] = useState(false);
    const change = async (next: boolean) => {
        if (isBusy.current) return;
        const answer = runPress(() => onChange(next));
        if (!(answer instanceof Promise)) return;
        isBusy.current = true;
        setIsWorking(true);
        const release = pressedPlaces.hold();
        await answer;
        release();
        isBusy.current = false;
        setIsWorking(false);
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
