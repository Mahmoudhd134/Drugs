import {useRef, useState} from "react";
import {Copy} from "lucide-react";
import {useTranslation} from "react-i18next";
import {Button} from "../../../ui/button/Button.tsx";
import {Words} from "../../../ui/text/Words.tsx";
import {copyText} from "../../../utils/clipboard.ts";

/** A message that is ready to send. For now: its text and "copy the text", which copies it letter for letter. */
export const ReadyMessage = ({text}: { text: string }) => {
    const {t} = useTranslation();
    const button = useRef<HTMLButtonElement>(null);
    const [copied, setCopied] = useState<{ of: string; isWell: boolean } | null>(null);

    const copy = async () => {
        setCopied(null);
        const isWell = await copyText(text);
        // The older way of copying takes the focus for a moment
        if (document.activeElement === document.body) button.current?.focus({preventScroll: true});
        setCopied({of: text, isWell});
        if (!isWell) return "notDone";
    };

    return (
        <div className="flex flex-col gap-3">
            <p className="max-w-measure rounded-inner bg-surface-quiet p-4 leading-read whitespace-pre-line wrap-break-word"><Words>{text}</Words></p>
            <div className="flex flex-wrap items-center gap-3">
                <Button ref={button} icon={Copy} onPress={copy}>{t("readyMessage.copy")}</Button>
                <p role="status" className="text-support text-ink-soft">
                    {copied?.of === text && t(copied.isWell ? "readyMessage.copied" : "readyMessage.notCopied")}
                </p>
            </div>
        </div>
    );
};
