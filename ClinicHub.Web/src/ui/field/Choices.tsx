import {useId} from "react";
import {Radio} from "@base-ui/react/radio";
import {RadioGroup} from "@base-ui/react/radio-group";
import type {FieldIds} from "./fieldIds.ts";
import {cx} from "../cx.ts";
import {Words} from "../text/Words.tsx";
import type {ChoiceFieldProps, Option} from "./types.ts";

/** The options of a ChoiceField, all in sight: one stop for Tab, the arrows move and choose. */
export const Choices = <T extends string | number>({ids, invalid, options, value, onChange, layout = "beside"}:
    Pick<ChoiceFieldProps<T>, "options" | "value" | "onChange" | "layout"> & { ids: FieldIds; invalid: boolean }) => (
    <RadioGroup value={value} onValueChange={next => onChange(next as T)} aria-labelledby={ids.label} aria-describedby={ids.describedBy}
                aria-invalid={invalid || undefined}
                // With the focus inside, a press on a label would take it away for a moment, as if the field was left
                onMouseDown={event => {
                    if (event.currentTarget.contains(document.activeElement)) event.preventDefault();
                }}
                className={cx("flex gap-2", layout === "under" ? "flex-col" : "flex-wrap")}>
        {options.map(option => <Choice key={option.value} option={option} invalid={invalid}/>)}
    </RadioGroup>
);

const Choice = <T extends string | number>({option, invalid}: { option: Option<T>; invalid: boolean }) => {
    const id = useId();
    return (
        <label className={cx("group/choice outlined focus-ring-within flex min-h-control min-w-0 cursor-pointer items-center gap-2 rounded-control bg-surface px-3 py-1 transition-colors duration-press has-data-checked:border-main has-data-checked:bg-main-soft-strong not-has-data-checked:hover:bg-main-soft",
            invalid ? "border-danger" : "border-edge")}>
            <Radio.Root value={option.value} aria-labelledby={id} aria-describedby={option.note ? `${id}-note` : undefined}
                        className="fully-round outlined grid size-4 shrink-0 place-items-center border-edge outline-none group-hover/choice:not-data-checked:border-main-edge data-checked:border-main data-checked:bg-main">
                <Radio.Indicator className="fully-round size-2 bg-on-main"/>
            </Radio.Root>
            <span className="min-w-0 wrap-anywhere">
                <span id={id} className="block"><Words>{option.label}</Words></span>
                {option.note && <span id={`${id}-note`} className="block text-support text-ink-soft"><Words>{option.note}</Words></span>}
            </span>
        </label>
    );
};
