import {useTranslation} from "react-i18next";
import {Select} from "@base-ui/react/select";
import {Check, ChevronDown} from "lucide-react";
import {usePortalPlace} from "../root/portalPlace.ts";
import {FieldFrame, ReadOnlyField} from "./FieldFrame.tsx";
import {partOfField, useFieldIds} from "./fieldIds.ts";
import {box, list, listLine} from "./look.ts";
import {cx} from "../cx.ts";
import type {SelectFieldProps} from "./types.ts";

export const SelectField = <T extends string | number>({options, value, onChange, readOnly, ...texts}: SelectFieldProps<T>) => {
    const {t} = useTranslation();
    const ids = useFieldIds(texts);
    const place = usePortalPlace();
    const chosen = options.find(option => option.value === value)?.label;
    if (readOnly) return <ReadOnlyField {...texts}>{chosen}</ReadOnlyField>;
    return (
        <FieldFrame ids={ids} {...texts}>
            <Select.Root value={value} onValueChange={next => next !== null && onChange(next)} modal={false}>
                <Select.Trigger id={ids.control} aria-labelledby={ids.label} aria-describedby={ids.describedBy} aria-invalid={texts.error ? true : undefined}
                                className={cx(box, "flex cursor-pointer items-center justify-between gap-2")}>
                    <span className={cx("min-w-0 wrap-anywhere", chosen === undefined && "text-ink-soft")}><bdi>{chosen ?? t("ui.choose")}</bdi></span>
                    <ChevronDown aria-hidden className="size-icon text-ink-soft"/>
                </Select.Trigger>
                <Select.Portal container={place}>
                    <Select.Positioner alignItemWithTrigger={false} sideOffset={8} collisionPadding={8} className="z-dialog outline-none">
                        <Select.Popup className={list} {...partOfField(ids)}>
                            {options.map(option => (
                                <Select.Item key={option.value} value={option.value} className={listLine}>
                                    <span className="min-w-0 flex-1 wrap-anywhere">
                                        <Select.ItemText className="block"><bdi>{option.label}</bdi></Select.ItemText>
                                        {option.note && <span className="block text-support text-ink-soft">{option.note}</span>}
                                    </span>
                                    <Select.ItemIndicator><Check aria-hidden className="size-icon text-main-ink"/></Select.ItemIndicator>
                                </Select.Item>
                            ))}
                        </Select.Popup>
                    </Select.Positioner>
                </Select.Portal>
            </Select.Root>
        </FieldFrame>
    );
};
