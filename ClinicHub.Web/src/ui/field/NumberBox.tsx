import {useState} from "react";
import {FieldFrame, ReadOnlyField} from "./FieldFrame.tsx";
import {useFieldIds} from "./fieldIds.ts";
import {cleanInPlace, numberDraft, numberOf} from "./digits.ts";
import {box} from "./look.ts";
import {cx} from "../cx.ts";
import type {NumberFieldProps} from "./types.ts";

type Unit = {
    shown: string;
    /** What a screen reader says for it. */
    read: string;
    /** Before the number. */
    first?: boolean;
};

const written = (value: number | null, useGrouping: boolean) =>
    value === null ? "" : value.toLocaleString("en-US", {useGrouping, maximumFractionDigits: 20});

/**
 * A number and its unit: NumberField and MoneyField. A number past `min` or `max` is given as it was typed and the page says
 * what is wrong: corrected here, 500 would become 120 unnoticed.
 */
export const NumberBox = ({value, onChange, min, decimals = 0, unit, readOnly, onLeave, ...texts}: Omit<NumberFieldProps, "unit"> & { unit?: Unit }) => {
    const ids = useFieldIds(texts);
    // What is being typed («12.», «-»), kept as long as it stands for the value
    const [draft, setDraft] = useState("");
    const [inside, setInside] = useState(false);
    const unitId = `${ids.control}-unit`;
    const unitText = unit && (
        <span className="text-ink-soft">
            <span aria-hidden>{unit.shown}</span>
            <span id={unitId} hidden>{unit.read}</span>
        </span>
    );

    if (readOnly) {
        const number = <bdi dir="ltr" className="tabular">{written(value, true)}</bdi>;
        const word = unit && (unit.read === unit.shown ? unit.shown : <span role="img" aria-label={unit.read}>{unit.shown}</span>);
        return (
            <ReadOnlyField {...texts}>
                {value === null ? "" : unit ? <>{unit.first && <>{word} </>}{number}{!unit.first && <> {word}</>}</> : number}
            </ReadOnlyField>
        );
    }

    const belowZero = min !== undefined && min < 0;
    const shown = !inside ? written(value, true) : numberOf(draft, decimals) === value ? draft : written(value, false);
    return (
        <FieldFrame ids={ids} {...texts} onLeave={onLeave}>
            <div className={cx("flex items-center gap-2", unit?.first && "flex-row-reverse justify-end")}>
                <input id={ids.control} type="text" autoComplete="off" dir="ltr"
                       inputMode={belowZero ? "text" : decimals > 0 ? "decimal" : "numeric"}
                       value={shown}
                       aria-describedby={[unit && unitId, ids.describedBy].filter(Boolean).join(" ") || undefined}
                       aria-invalid={texts.error ? true : undefined}
                       onFocus={() => {
                           setDraft(written(value, false));
                           setInside(true);
                       }}
                       onBlur={() => setInside(false)}
                       onChange={event => {
                           const typed = cleanInPlace(event.currentTarget, text => numberDraft(text, decimals, belowZero));
                           const next = numberOf(typed, decimals);
                           setDraft(typed);
                           if (next !== value) onChange(next);
                       }}
                       className={cx(box, "max-w-field-short tabular rtl:text-end")}/>
                {unitText}
            </div>
        </FieldFrame>
    );
};
