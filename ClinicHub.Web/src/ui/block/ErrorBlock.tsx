import {useRef, useState} from "react";
import {useTranslation} from "react-i18next";
import {Button} from "../button/Button.tsx";
import {cx} from "../cx.ts";
import {runPress} from "../root/runPress.ts";
import {Words} from "../text/Words.tsx";
import {headingsAbove, useFocusAfter} from "./focusAfter.ts";
import type {ErrorBlockProps} from "./types.ts";

const headingOver = (block: HTMLElement) => {
    const headings = headingsAbove(block);
    return () => headings;
};

export const ErrorBlock = ({text, onTryAgain, size = "part"}: ErrorBlockProps) => {
    const {t} = useTranslation();
    const block = useRef<HTMLDivElement>(null);
    /** Each time it failed again the sentence is a new one, so that it is read out again. */
    const [failures, setFailures] = useState(0);
    useFocusAfter(block, headingOver);

    const tryAgain = async () => {
        const outcome = await runPress(onTryAgain);
        if (outcome === "notDone") setFailures(count => count + 1);
        return outcome;
    };
    return (
        <div ref={block} data-block className={cx("flex flex-col items-start gap-3", size === "page" ? "py-12" : "py-4")}>
            <p role="alert" className="max-w-measure wrap-anywhere">
                <span key={failures}><Words>{text ?? t(size === "page" ? "ui.pageNotShown" : "ui.notShown")}</Words></span>
            </p>
            <Button onPress={tryAgain}>{t("ui.tryAgain")}</Button>
        </div>
    );
};
