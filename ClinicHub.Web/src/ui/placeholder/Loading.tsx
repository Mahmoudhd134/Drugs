import {useEffect, useRef, useState} from "react";
import {useTranslation} from "react-i18next";
import type {LoadingProps} from "./types.ts";

const SHOWN_AFTER = 300;
const SAID_AFTER = 2000;
const TOO_LONG_AFTER = 10_000;

export const Loading = ({children, onTooLong}: LoadingProps) => {
    const {t} = useTranslation();
    const [isShown, setIsShown] = useState(false);
    const [isSaid, setIsSaid] = useState(false);
    const tellTooLong = useRef(onTooLong);
    useEffect(() => {
        tellTooLong.current = onTooLong;
    });

    useEffect(() => {
        const timers = [
            setTimeout(() => setIsShown(true), SHOWN_AFTER),
            setTimeout(() => setIsSaid(true), SAID_AFTER),
            setTimeout(() => tellTooLong.current?.(), TOO_LONG_AFTER),
        ];
        return () => timers.forEach(clearTimeout);
    }, []);

    return (
        <div className="relative">
            {isShown && children}
            {/* Over the placeholders, so that they don't move. Here from the start, empty, so that its words are read out */}
            <div role="status" aria-live="polite" className="absolute inset-x-0 top-1 flex justify-center">
                {isSaid && <span className="rounded-control bg-surface px-3 text-support text-ink-soft shadow-raised">{t("ui.loading")}</span>}
            </div>
        </div>
    );
};
