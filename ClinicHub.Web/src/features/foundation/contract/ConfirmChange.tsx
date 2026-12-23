import {type ReactNode, useEffect, useState} from "react";
import {CircleAlert} from "lucide-react";
import {useTranslation} from "react-i18next";
import {getErrorMessage, toApiError} from "../../../api/errors.ts";
import {Words} from "../../../ui/text/Words.tsx";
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
    /** The change by its name, and what makes it. */
    act: { label: string; onPress: () => Promise<unknown> };
    /** Who is affected and what stays, when there is more to say. */
    children?: ReactNode;
};

/** Before a setting changes: what it is and what it becomes. The change starts now. */
export const ConfirmChange = ({open, onClose, title, from, to, act, children}: Props) => {
    const {t} = useTranslation();
    const [problem, setProblem] = useState<string | null>(null);
    useEffect(() => {
        if (open) setProblem(null);
    }, [open]);

    const change = async () => {
        setProblem(null);
        try {
            await act.onPress();
        } catch (error) {
            // Without an answer nobody knows whether it was made
            setProblem(toApiError(error) ? getErrorMessage(error) : t("confirmChange.unknown"));
            return;
        }
        onClose();
    };

    const values = [[t("confirmChange.now"), from], [t("confirmChange.after"), to]];
    return (
        <Window open={open} onClose={onClose} title={title} act={{label: act.label, onPress: change}}>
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
                    {problem && <p className="flex items-start gap-2 text-danger-ink"><CircleAlert className="size-icon" aria-hidden/><span className="min-w-0"><Words>{problem}</Words></span></p>}
                </div>
            </div>
        </Window>
    );
};
