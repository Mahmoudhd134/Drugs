import type {FC} from "react";
import {useTranslation} from "react-i18next";
import {Words} from "../../../ui/text/Words.tsx";
import {Window} from "../../../ui/window/Window.tsx";
import {TEMPORARY_PROOF} from "./temporaryProof.ts";
import {useOneAnswer} from "./useOneAnswer.ts";

export type ConfirmWithPinProps = {
    open: boolean;
    /** What the person confirms, whole: «خصم 50 ج لعلي حسن». The command sends the same sentence's key to the API. */
    sentence: string;
    /** They confirmed: once, however often it is pressed. The proof goes with the command (`IPinConfirmation` of the API). */
    onConfirm: (proof: string) => void;
    /** «ليس الآن», Esc or the close button. Nothing happens. */
    onCancel: () => void;
};

/** An act its person confirms. For now the sentence and two buttons, and the proof is good in a trial clinic only. */
export const ConfirmWithPin: FC<ConfirmWithPinProps> = ({open, sentence, onConfirm, onCancel}) => {
    const {t} = useTranslation();
    const once = useOneAnswer(open);
    return (
        <Window
            open={open}
            onClose={() => once(onCancel)}
            title={t("staffing.confirm.title")}
            act={{label: t("staffing.confirm.act"), records: true, onPress: () => once(() => onConfirm(TEMPORARY_PROOF))}}
        >
            <p className="font-label wrap-break-word"><Words>{sentence}</Words></p>
        </Window>
    );
};
