import {useCallback, useLayoutEffect, useRef} from "react";
import {Check, CircleQuestionMark, X} from "lucide-react";
import {useTranslation} from "react-i18next";
import {Button} from "../button/Button.tsx";
import {IconButton} from "../button/IconButton.tsx";
import {cx} from "../cx.ts";
import {Words} from "../text/Words.tsx";
import type {Icon} from "../types.ts";
import type {Result, ResultMessageProps} from "./types.ts";

const MARKS: Record<Result["kind"], Icon> = {done: Check, failed: X, unknown: CircleQuestionMark};

/** What its act is, when the page gives no words. A failed act left nothing to take back. */
const OWN_ACTS = {done: "ui.undo", failed: "ui.tryAgain", unknown: "ui.checkNow"} as const;

export const ResultMessage = ({result, onClose}: ResultMessageProps) => {
    const {t} = useTranslation();
    const box = useRef<HTMLDivElement>(null);
    const hadFocus = useRef(false);
    const hasActs = Boolean(result?.act || result?.next?.length);
    const Mark = result && MARKS[result.kind];

    // Runs when the buttons of a result go, before they leave the page
    const buttons = useCallback((element: HTMLDivElement | null) => () => {
        hadFocus.current = !!element?.contains(document.activeElement);
    }, []);
    // The focus was on a button that is gone. It stays here, so that Tab goes on from here, but on no act
    useLayoutEffect(() => {
        if (hadFocus.current) box.current?.focus({preventScroll: true});
        hadFocus.current = false;
    }, [result?.id]);

    return (
        <div
            ref={box}
            tabIndex={-1}
            className={cx(
                "outline-none message-change",
                result
                    ? "flex flex-wrap items-center gap-x-3 gap-y-1 rounded-control bg-surface px-3 py-1 shadow-raised"
                    : "-translate-y-2 opacity-0",
            )}
        >
            {Mark && <Mark className={cx("size-icon", result.kind === "failed" && "text-danger-ink")} aria-hidden/>}
            {result?.number !== undefined && <span className="tabular text-name leading-tight font-number">{result.number}</span>}
            {/* Both are here from the first load: a screen reader only hears a change in a place it knows. A new id is a new
                sentence, also with the same words */}
            <div className="min-w-field-short flex-1 wrap-break-word">
                <p role="status" aria-live="polite">{result && result.kind !== "failed" && <span key={result.id}><Words>{result.text}</Words></span>}</p>
                <p role="alert" aria-live="assertive">{result?.kind === "failed" && <span key={result.id}><Words>{result.text}</Words></span>}</p>
            </div>
            {result && (
                // On the phone the acts have a row of their own under the sentence, and the close button ends it: Tab goes as they stand
                <div key={result.id} ref={buttons} className={cx("flex items-end gap-x-3", hasActs && "w-full justify-between tablet:w-auto")}>
                    {hasActs && (
                        <div className="flex min-w-0 flex-wrap items-center gap-2">
                            {result.act && (
                                <Button size="line" kind={result.kind === "unknown" ? "main" : "normal"} name={result.act.name} records={result.act.records} onPress={result.act.onPress}>
                                    {result.act.label ?? t(OWN_ACTS[result.kind])}
                                </Button>
                            )}
                            {result.next?.slice(0, 2).map(({label, name, onPress, records}) =>
                                <Button key={label} name={name} size="line" kind="quiet" records={records} onPress={onPress}>{label}</Button>)}
                        </div>
                    )}
                    <IconButton icon={X} name={t("ui.close")} size="line" onPress={onClose}/>
                </div>
            )}
        </div>
    );
};
