import {useRef, useState} from "react";
import {useTranslation} from "react-i18next";
import {Select} from "@base-ui/react/select";
import {Check, ChevronDown} from "lucide-react";
import {ignoreHeld} from "../root/heldKey.ts";
import {NotRecorded} from "../root/NotRecorded.tsx";
import {usePortalPlace} from "../root/portalPlace.ts";
import {usePressOutside} from "../root/usePressOutside.ts";
import {ClearButton} from "./ClearButton.tsx";
import {FieldFrame, ReadOnlyField} from "./FieldFrame.tsx";
import {partOfField, useFieldIds} from "./fieldIds.ts";
import {box, list, listLine, offBox} from "./look.ts";
import {cx} from "../cx.ts";
import {Words} from "../text/Words.tsx";
import type {SelectFieldProps} from "./types.ts";
import {refuseKeys, useRefusal} from "./useRefusal.ts";

const OPENING_KEYS = ["Enter", " ", "ArrowDown", "ArrowUp"];

export const SelectField = <T extends string | number>({options, value, onChange, onClear, readOnly, records, ...texts}: SelectFieldProps<T>) => {
    const {t} = useTranslation();
    const ids = useFieldIds(texts);
    const place = usePortalPlace();
    const {layerClassName, tell} = usePressOutside();
    const {isRefusing, tell: tellWhy, reason, describedBy} = useRefusal(records, ids.describedBy);
    const [isOpen, setIsOpen] = useState(false);
    const trigger = useRef<HTMLButtonElement>(null);
    const chosen = options.find(option => option.value === value)?.label;
    if (readOnly) return <ReadOnlyField {...texts}>{chosen}</ReadOnlyField>;
    return (
        <FieldFrame ids={ids} {...texts}>
            <Select.Root value={value} onValueChange={next => {
                             if (next === null) return;
                             if (isRefusing) tellWhy();
                             else onChange(next);
                         }}
                         open={isOpen}
                         onOpenChange={(next, {reason}) => {
                             if (next && isRefusing) return tellWhy();
                             setIsOpen(next);
                             tell(next, reason);
                         }} modal={false}>
                <div className="flex items-center gap-2">
                    <Select.Trigger ref={trigger} onKeyDownCapture={ignoreHeld} {...isRefusing && refuseKeys(OPENING_KEYS, tellWhy)} id={ids.control} aria-labelledby={ids.label} aria-describedby={describedBy} aria-disabled={isRefusing || undefined} aria-invalid={texts.error ? true : undefined}
                                    className={cx(isRefusing ? offBox : box, "flex cursor-pointer items-center justify-between gap-2 text-start")}>
                        <span className={cx("min-w-0 wrap-anywhere", chosen === undefined && "text-ink-soft")}><Words>{chosen ?? t("ui.choose")}</Words></span>
                        <ChevronDown aria-hidden className="size-icon text-ink-soft"/>
                    </Select.Trigger>
                    {onClear && (
                        <ClearButton of={texts.label} records={records} isEmpty={value === null} onPress={() => {
                            trigger.current?.focus({preventScroll: true});
                            onClear();
                        }}/>
                    )}
                </div>
                <Select.Portal container={place}>
                    <Select.Backdrop className={layerClassName}/>
                    <Select.Positioner alignItemWithTrigger={false} sideOffset={8} collisionPadding={8} className="z-dialog outline-none">
                        <Select.Popup onKeyDownCapture={ignoreHeld} className={list} {...partOfField(ids)}>
                            {options.map(option => (
                                <Select.Item key={option.value} value={option.value} className={listLine}>
                                    <span className="min-w-0 flex-1 wrap-anywhere">
                                        <Select.ItemText className="block"><Words>{option.label}</Words></Select.ItemText>
                                        {option.note && <span className="block text-support text-ink-soft"><Words>{option.note}</Words></span>}
                                    </span>
                                    <Select.ItemIndicator><Check aria-hidden className="size-icon text-main-ink"/></Select.ItemIndicator>
                                </Select.Item>
                            ))}
                        </Select.Popup>
                    </Select.Positioner>
                </Select.Portal>
            </Select.Root>
            {reason && <NotRecorded {...reason}/>}
        </FieldFrame>
    );
};
