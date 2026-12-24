import {useRef} from "react";
import {cx} from "../cx.ts";
import {firstFieldIn} from "../root/focus.ts";
import {NotRecorded} from "../root/NotRecorded.tsx";
import {Choices} from "./Choices.tsx";
import {ClearButton} from "./ClearButton.tsx";
import {FieldFrame, ReadOnlyField} from "./FieldFrame.tsx";
import {useFieldIds} from "./fieldIds.ts";
import type {ChoiceFieldProps} from "./types.ts";
import {refuseKeys, useRefusal} from "./useRefusal.ts";

const CHANGING_KEYS = ["ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight"];

export const ChoiceField = <T extends string | number>({options, value, onChange, onClear, layout, readOnly, records, ...texts}: ChoiceFieldProps<T>) => {
    const ids = useFieldIds(texts);
    const {isRefusing, tell, reason, describedBy} = useRefusal(records, ids.describedBy);
    const choices = useRef<HTMLDivElement>(null);
    if (readOnly) return <ReadOnlyField {...texts}>{options.find(option => option.value === value)?.label}</ReadOnlyField>;
    return (
        <FieldFrame ids={ids} group {...texts}>
            <div className="flex flex-wrap items-center gap-2">
                <div ref={choices} {...isRefusing && refuseKeys(CHANGING_KEYS, tell)} className={cx("min-w-0", layout === "under" && "w-full")}><Choices ids={{...ids, describedBy}} invalid={Boolean(texts.error)} isRefusing={isRefusing} options={options} value={value} onChange={isRefusing ? tell : onChange} layout={layout}/></div>
                {onClear && (
                    <ClearButton of={texts.label} records={records} isEmpty={value === null} onPress={() => {
                        if (choices.current) firstFieldIn(choices.current)?.focus({preventScroll: true});
                        onClear();
                    }}/>
                )}
            </div>
            {reason && <NotRecorded {...reason}/>}
        </FieldFrame>
    );
};
