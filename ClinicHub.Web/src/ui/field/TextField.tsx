import {useLanguage} from "../../hooks/useLanguage.ts";
import {NotRecorded} from "../root/NotRecorded.tsx";
import {directionOf} from "../text/direction.ts";
import {FieldFrame, ReadOnlyField} from "./FieldFrame.tsx";
import {useFieldIds} from "./fieldIds.ts";
import {cleanInPlace, onlyDigits, phoneDigits, phoneInGroups, phoneOrText} from "./digits.ts";
import {box} from "./look.ts";
import {cx} from "../cx.ts";
import type {TextFieldProps} from "./types.ts";
import {useRefusal} from "./useRefusal.ts";

const INPUT = {
    text: {type: "text"},
    phone: {type: "tel", clean: phoneDigits},
    pin: {type: "password", inputMode: "numeric", clean: onlyDigits},
} as const;

export const TextField = ({value, onChange: give, kind = "text", keepsLetters, long, short, maxLength, readOnly, records, ...texts}: TextFieldProps) => {
    const {dir: page} = useLanguage();
    const ids = useFieldIds(texts);
    const {isRefusing, tell, reason, describedBy} = useRefusal(records, ids.describedBy);
    const onChange = (next: string) => {
        // Said once: read out at every letter it would be in the way. What is typed is never taken away
        if (isRefusing && reason?.told === 0) tell();
        give(next);
    };
    if (readOnly) return <ReadOnlyField {...texts} ltr={kind === "phone"}>{kind === "pin" ? value.replace(/./g, "•") : kind === "phone" ? phoneInGroups(value) : value}</ReadOnlyField>;

    const {type, ...how} = INPUT[kind];
    const cleaned = "clean" in how ? kind === "phone" && keepsLetters ? phoneOrText : how.clean : null;
    const clean = cleaned && ((text: string) => cleaned(text).slice(0, maxLength));
    // «Panadol (500)» is written from left to right, and still stands at the start side
    const own = clean ? "ltr" : directionOf(value, page);
    const isTurned = own !== page;
    // Patients' names and numbers are never offered from what was typed on this device before
    const shared = {id: ids.control, value, dir: clean || isTurned ? own : undefined, autoComplete: "off", "aria-describedby": describedBy, "aria-invalid": texts.error ? true : undefined};
    return (
        <FieldFrame ids={ids} {...texts}>
            {long && kind === "text"
                // The text itself, unseen behind the field, gives both their height
                ? <div data-text={value} className="grid after:invisible after:col-start-1 after:row-start-1 after:outlined after:min-w-0 after:px-3 after:py-2 after:whitespace-pre-wrap after:wrap-anywhere after:content-[attr(data-text)_'_']">
                    <textarea {...shared} rows={3} maxLength={maxLength} onChange={event => onChange(event.target.value)}
                              className={cx(box, isTurned && "text-end", "col-start-1 row-start-1 resize-none overflow-hidden py-2 wrap-anywhere")}/>
                </div>
                : <input {...shared} type={type} inputMode={"inputMode" in how ? how.inputMode : undefined}
                         // A pasted number is cleaned before it is cut
                         maxLength={clean ? undefined : maxLength}
                         onChange={event => {
                             const next = clean ? cleanInPlace(event.currentTarget, clean) : event.target.value;
                             if (next !== value) onChange(next);
                         }}
                         className={cx(box, clean && "tabular", isTurned && "text-end", short && "max-w-field-short")}/>}
            {reason && <NotRecorded {...reason} typed/>}
        </FieldFrame>
    );
};
