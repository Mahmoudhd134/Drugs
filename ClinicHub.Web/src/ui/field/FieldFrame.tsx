import {type FocusEvent, type ReactNode} from "react";
import {useTranslation} from "react-i18next";
import {CircleAlert} from "lucide-react";
import {whenReleased} from "../root/whenReleased.ts";
import {Words} from "../text/Words.tsx";
import {type FieldIds, partOfField, type Texts, useFieldIds} from "./fieldIds.ts";

/** The label above, the help under it, the control, then the error. */
export const FieldFrame = ({ids, group, label, help, error, optional, onLeave, children}: Texts & {
    ids: FieldIds;
    /** The control is no single input: it takes its name from the label by `aria-labelledby`. */
    group?: boolean;
    children: ReactNode;
}) => {
    const {t} = useTranslation();
    const leave = ({target, relatedTarget}: FocusEvent) => {
        // The browser's own window lost the focus, not the field
        if (document.activeElement === target) return;
        // On the way out of an open list the focus passes through a guard of the library
        if (relatedTarget?.hasAttribute("data-base-ui-focus-guard")) return;
        if (!relatedTarget?.closest(`[data-field-part="${CSS.escape(ids.control)}"]`)) whenReleased(() => onLeave?.());
    };
    return (
        <div className="flex min-w-0 flex-col gap-2" onBlur={leave} {...partOfField(ids)}>
            <div className="flex flex-col gap-1">
                <div className="flex flex-wrap gap-x-2">
                    {group
                        ? <span id={ids.label} className="font-label"><Words>{label}</Words></span>
                        : <label id={ids.label} htmlFor={ids.control} className="font-label"><Words>{label}</Words></label>}
                    {optional && <span id={ids.optional} className="text-ink-soft">{t("ui.optional")}</span>}
                </div>
                {help && <p id={ids.help} className="text-support text-ink-soft"><Words>{help}</Words></p>}
            </div>
            {children}
            {error && <FieldError id={ids.error}>{error}</FieldError>}
        </div>
    );
};

export const FieldError = ({id, children}: { id: string; children: ReactNode }) => (
    <div className="flex items-start gap-2 text-support text-danger-ink">
        <CircleAlert aria-hidden className="size-icon"/>
        <p id={id} className="min-w-0 wrap-anywhere"><Words>{children}</Words></p>
    </div>
);

/** The value as text, in place of the field. */
export const ReadOnlyField = ({children, ltr, label, ...texts}: Texts & { children: ReactNode; ltr?: boolean }) => {
    const ids = useFieldIds(texts);
    return (
        <div role="group" aria-labelledby={ids.label} aria-describedby={ids.describedBy}>
            <FieldFrame ids={ids} group label={label} help={texts.help} error={texts.error} optional={texts.optional}>
                <p className="whitespace-pre-wrap wrap-anywhere">
                    {children === "" || children === null || children === undefined ? "—" : typeof children === "string" && !ltr ? <Words>{children}</Words> : <bdi dir={ltr ? "ltr" : undefined}>{children}</bdi>}
                </p>
            </FieldFrame>
        </div>
    );
};
