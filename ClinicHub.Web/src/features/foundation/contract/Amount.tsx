import {useLanguage} from "../../../hooks/useLanguage.ts";
import {Words} from "../../../ui/text/Words.tsx";
import {formatAmount} from "./formatAmount.ts";

/** An amount of money on a screen; a screen reader hears «جنيه», not the letter. */
export const Amount = ({children}: { children: number }) => {
    const {language} = useLanguage();
    return (
        <span className="relative">
            <span aria-hidden><Words>{formatAmount(children, language)}</Words></span>
            <span className="unseen">{formatAmount(children, language, "read")}</span>
        </span>
    );
};
