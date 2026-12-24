import {type ReactNode, useEffect, useState} from "react";
import {useTranslation} from "react-i18next";
import {Words} from "../../../ui/text/Words.tsx";
import type {Act, Done} from "../../../ui/types.ts";
import {Window} from "../../../ui/window/Window.tsx";

type Props = {
    open: boolean;
    /** Giving up. It changes nothing. Also called after the change was made. */
    onClose: () => void;
    /** The change and the thing's own name, as a question. */
    title: string;
    /** What changes, and that alone: each value now and after, as the clinic reads them («300 ج»). A name only when there are several. */
    changes: readonly { name?: string; from: string; to: string }[];
    /** The change by its name, and what makes it. When it answers that it wasn't made, or that nobody knows, the window stays and says so. */
    act: Pick<Act, "label"> & { onPress: () => Done | Promise<Done> };
    /** Why it wasn't made, when the page knows more than that. */
    problem?: string;
    /** Who is affected and what stays, when there is more to say. */
    children?: ReactNode;
};

/** Before a setting changes: what it is and what it becomes. The change starts now. */
export const ConfirmChange = ({open, onClose, title, changes, act, problem, children}: Props) => {
    const {t} = useTranslation();
    const [outcome, setOutcome] = useState<Done>();
    useEffect(() => {
        if (open) setOutcome(undefined);
    }, [open]);

    const change = async () => {
        setOutcome(undefined);
        let answer: Done = "notDone";
        try {
            answer = await act.onPress();
        } finally {
            // Also after an error nobody expected, which goes on to where every such error goes
            setOutcome(answer);
        }
        if (!answer) onClose();
        return answer;
    };

    const error = outcome ? problem ?? t(outcome === "unknown" ? "confirmChange.unknown" : "confirmChange.notDone") : undefined;
    return (
        <Window open={open} onClose={onClose} title={title} error={error} act={{label: act.label, onPress: change, records: true}}>
            <div className="flex flex-col gap-4">
                {changes.map(({name, from, to}, index) => (
                    <section key={name ?? index} aria-label={name} className="flex flex-col gap-2">
                        {name && <h3 className="font-label"><Words>{name}</Words></h3>}
                        <dl className="line-between rounded-inner bg-surface-quiet px-4">
                            {[[t("confirmChange.now"), from], [t("confirmChange.after"), to]].map(([when, value]) => (
                                <div key={when} className="flex min-h-control flex-wrap items-center justify-between gap-x-4 py-2">
                                    <dt className="text-ink-soft"><Words>{when}</Words></dt>
                                    <dd className="min-w-0 font-strong wrap-break-word"><Words>{value}</Words></dd>
                                </div>
                            ))}
                        </dl>
                    </section>
                ))}
                {children && <div><Words>{children}</Words></div>}
                <p>{t("confirmChange.startsNow")}</p>
            </div>
        </Window>
    );
};
