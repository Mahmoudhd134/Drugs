import {useRef} from "react";
import {useTranslation} from "react-i18next";
import {Button} from "../../../ui/button/Button.tsx";
import type {Press} from "../../../ui/types.ts";

type Props = {
    /** Whose part it is: the button says it too, since several may stand under each other. */
    of?: string;
    onAskAgain: Press;
};

/** In the place of a part that couldn't be shown: the sentence, and "try again" for this part only. */
export const NotShown = ({of, onAskAgain}: Props) => {
    const {t} = useTranslation();
    const box = useRef<HTMLDivElement>(null);
    const askAgain = async () => {
        const holder = box.current?.closest<HTMLElement>("[data-line], [data-place]");
        const outcome = await onAskAgain();
        // The button goes when the part is shown: the focus stays with the part
        window.setTimeout(() => {
            if (!box.current && (!document.activeElement || document.activeElement === document.body)) holder?.focus({preventScroll: true});
        });
        return outcome;
    };
    return (
        <div ref={box} className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <p className="text-ink-soft">{t("places.failed")}</p>
            <Button size="line" onPress={askAgain} name={of === undefined ? undefined : t("places.tryAgainOf", {name: of})}>{t("places.tryAgain")}</Button>
        </div>
    );
};
