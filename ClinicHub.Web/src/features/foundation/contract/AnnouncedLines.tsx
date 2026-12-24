import {type ReactNode, useId} from "react";
import {useTranslation} from "react-i18next";
import {Loading} from "../../../ui/placeholder/Loading.tsx";
import {Placeholder} from "../../../ui/placeholder/Placeholder.tsx";
import {Words} from "../../../ui/text/Words.tsx";
import {NotShown} from "../components/NotShown.tsx";
import type {SetupLine} from "./parts.ts";
import type {ReadPlace} from "./places.ts";
import {useAnnounced} from "./useAnnounced.ts";

type Props<T> = {
    /** Above the lines, when there are any. */
    heading?: string;
    read: ReadPlace<T>;
    /** One answer of a module, as this screen shows it. */
    show: (answer: T, line: SetupLine) => ReactNode;
};

/**
 * What the modules announce at a place, each at its own line, in the fixed order. One that couldn't answer says so in its
 * place and is asked again alone. Nobody announces: nothing at all, the heading included.
 */
export const AnnouncedLines = <T, >({heading, read, show}: Props<T>) => {
    const {t} = useTranslation();
    const headingId = useId();
    const {entries, failed, askAll, askAgain} = useAnnounced(read);
    // The same element before and after the answer: the focus of "try again" finds the heading in it
    if (!entries) {
        return (
            <section data-place>
                {failed ? <NotShown onAskAgain={askAll}/> : <Loading><Placeholder shape="row" count={3}/></Loading>}
            </section>
        );
    }

    const shown = entries.filter(({answers, failed: isFailed}) => isFailed || answers.length > 0);
    if (shown.length === 0) return null;
    return (
        <section data-place aria-labelledby={heading ? headingId : undefined} className="flex flex-col gap-3">
            {heading && <h2 id={headingId} tabIndex={-1} className="text-section font-strong outline-none"><Words>{heading}</Words></h2>}
            <ul className="line-between rounded-surface bg-surface px-4 shadow-raised">
                {shown.map(({line, answers, failed: isFailed}) => (
                    <li key={line} data-line tabIndex={-1} className="flex min-h-row-setting flex-wrap items-center gap-x-4 gap-y-1 py-2 outline-none">
                        <span className="min-w-0 grow font-label wrap-break-word"><Words>{t(`parts.${line}`)}</Words></span>
                        {isFailed ? <NotShown of={t(`parts.${line}`)} onAskAgain={() => askAgain(line)}/> : (
                            <div className="min-w-0 text-ink-soft">
                                {answers.map((answer, index) => <div key={index}><Words>{show(answer, line)}</Words></div>)}
                            </div>
                        )}
                    </li>
                ))}
            </ul>
        </section>
    );
};
