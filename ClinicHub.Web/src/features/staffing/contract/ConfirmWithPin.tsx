import type {FC} from "react";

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
export const ConfirmWithPin: FC<ConfirmWithPinProps> = () => null;
