import {type ReactNode, useEffect, useState} from "react";
import {CircleAlert} from "lucide-react";
import {useTranslation} from "react-i18next";
import {Words} from "../../../ui/text/Words.tsx";
import type {Act, Outcome} from "../../../ui/types.ts";
import {Window} from "../../../ui/window/Window.tsx";

type Props = {
    open: boolean;
    /** Giving up. It changes nothing. Also called after the change was made. */
    onClose: () => void;
    /** The change and the thing's own name, as a question. */
    title: string;
    /** The value now and the value after, as the clinic reads them («300 ج»). */
    from: string;
    to: string;
    /** The change by its name, and what makes it. When it answers that it wasn't made, or that nobody knows, the window stays and says so. */
    act: Pick<Act, "label" | "onPress">;
    /** Why it wasn't made, when the page knows more than that. */
    problem?: string;
    /** Who is affected and what stays, when there is more to say. */
    children?: ReactNode;
};

/** Before a setting changes: what it is and what it becomes. The change starts now. */
export const ConfirmChange = ({open, onClose, title, from, to, act, problem, children}: Props) => {
    const {t} = useTranslation();
    const [outcome, setOutcome] = useState<Outcome>();
    useEffect(() => {
        if (open) setOutcome(undefined);
    }, [open]);

    const change = async () => {
        setOutcome(undefined);
        let answer: Outcome = "notDone";
        try {
            answer = await act.onPress();
        } finally {
            // Also after an error nobody expected, which goes on to where every such error goes
            setOutcome(answer);
        }
        if (!answer) onClose();
        return answer;
    };

    const values = [[t("confirmChange.now"), from], [t("confirmChange.after"), to]];
    return (
        <Window open={open} onClose={onClose} title={title} act={{label: act.label, onPress: change, records: true}}>
            <div className="flex flex-col gap-4">
                <dl className="line-between rounded-inner bg-surface-quiet px-4">
                    {values.map(([name, value]) => (
                        <div key={name} className="flex min-h-control flex-wrap items-center justify-between gap-x-4 py-2">
                            <dt className="text-ink-soft"><Words>{name}</Words></dt>
                            <dd className="min-w-0 font-strong wrap-break-word"><Words>{value}</Words></dd>
                        </div>
                    ))}
                </dl>
                {children && <div><Words>{children}</Words></div>}
                <p>{t("confirmChange.startsNow")}</p>
                <div role="alert">
                    {Boolean(outcome) && <p className="flex items-start gap-2 text-danger-ink"><CircleAlert className="size-icon" aria-hidden/><span className="min-w-0"><Words>{problem ?? t(outcome === "unknown" ? "confirmChange.unknown" : "confirmChange.notDone")}</Words></span></p>}
                </div>
            </div>
        </Window>
    );
};
