import {useLayoutEffect, useRef} from "react";
import {useTranslation} from "react-i18next";
import {Button} from "../../../ui/button/Button.tsx";
import {canTake, placeToReturn} from "../../../ui/root/focus.ts";
import type {Press} from "../../../ui/types.ts";

type Props = {
    /** Whose part it is: the button says it too, since several may stand under each other. */
    of?: string;
    onAskAgain: Press;
};

/**
 * In the place of a part that couldn't be shown: the sentence, and "try again" for this part only. When the part comes back the
 * focus goes from the button to its line (`data-line`); without one that can hold it, to the heading above: that of its place
 * (`data-place`), else the page's.
 */
export const NotShown = ({of, onAskAgain}: Props) => {
    const {t} = useTranslation();
    const box = useRef<HTMLDivElement>(null);
    useLayoutEffect(() => {
        const mounted = box.current;
        return () => {
            // Still in the page here, and before the button's own clean-up, which leaves a focus that found its place alone
            if (!mounted?.contains(document.activeElement)) return;
            const line = mounted.closest<HTMLElement>("[data-line]");
            const place = mounted.closest("[data-place]");
            queueMicrotask(() => {
                const active = document.activeElement;
                if (active && active !== document.body) return;
                if (canTake(line)) line.focus({preventScroll: true});
                if (!line || document.activeElement !== line) placeToReturn(place?.querySelector("h2") ?? null)?.focus({preventScroll: true});
            });
        };
    }, []);
    return (
        <div ref={box} className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <p className="text-ink-soft">{t("places.failed")}</p>
            <Button size="line" onPress={onAskAgain} name={of === undefined ? undefined : t("places.tryAgainOf", {name: of})}>{t("places.tryAgain")}</Button>
        </div>
    );
};
