import {useEffect, useState} from "react";
import {Palette} from "lucide-react";
import {useTranslation} from "react-i18next";

/** Long enough to read it twice. */
const SHOWN_FOR = 10_000;

/** One sentence over the page: it is read out, takes no press and no focus, moves nothing, and goes on its own. */
export const LookChanged = ({changed, clinic}: { changed: number | null; clinic: string }) => {
    const {t} = useTranslation();
    const [over, setOver] = useState<number | null>(null);
    useEffect(() => {
        if (changed === null) return;
        const timer = window.setTimeout(() => setOver(changed), SHOWN_FOR);
        return () => window.clearTimeout(timer);
    }, [changed]);
    return (
        // Here from the start, empty: what comes into it is read out
        <div
            role="status"
            // Above what the frame keeps at the end of the screen
            style={{insetBlockEnd: "var(--frame-end-height, 0px)"}}
            className="pointer-events-none fixed inset-x-0 z-message flex justify-center px-4 pb-4 computer:pb-6"
        >
            {changed !== null && changed !== over && (
                <p className="arrive-fade flex max-w-form items-center gap-3 rounded-inner bg-surface px-4 py-3 shadow-panel">
                    <Palette className="size-icon text-ink-soft" aria-hidden/>
                    <span className="min-w-0 wrap-break-word">{t("clinicLook.changed", {clinic})}</span>
                </p>
            )}
        </div>
    );
};
