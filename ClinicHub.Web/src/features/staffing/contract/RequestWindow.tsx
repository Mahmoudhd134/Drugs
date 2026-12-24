import type {FC} from "react";
import {useTranslation} from "react-i18next";
import {Button} from "../../../ui/button/Button.tsx";
import {Window} from "../../../ui/window/Window.tsx";
import {useSignedInStaffId} from "../../access/contract/signedInStaff.ts";
import {useOneAnswer} from "./useOneAnswer.ts";

export type RequestKind = "addStaff" | "replaceStaff" | "startStaff" | "changeNumber" | "changeJob" | "openFeature";

/** `by`: the staff member's id, null for the platform team. `at`: ISO UTC. */
export type RequestAnswer = { done: boolean; by: number | null; at: string };

export type RequestWindowProps = {
    open: boolean;
    /** `name` as the person who asked wrote it: «إضافة ليلى». */
    request: { kind: RequestKind; name: string };
    /** Pressed «تم» or «لم يتم». */
    onAnswer: (answer: RequestAnswer) => void;
    /** Closed without an answer: nothing was done. */
    onClose: () => void;
};

/** The window that does what a request asks. For now its name, «تم» and «لم يتم», for each of the six kinds. */
export const RequestWindow: FC<RequestWindowProps> = ({open, request, onAnswer, onClose}) => {
    const {t} = useTranslation();
    const staffId = useSignedInStaffId();
    const once = useOneAnswer(open);
    const answer = (done: boolean) => once(() => onAnswer({done, by: staffId, at: new Date().toISOString()}));
    return (
        <Window
            open={open}
            onClose={() => once(onClose)}
            title={request.name}
            act={{label: t("staffing.request.done"), records: true, onPress: () => answer(true)}}
        >
            {/* An answer, unlike the button that only closes */}
            <Button size="big" records onPress={() => answer(false)}>{t("staffing.request.notDone")}</Button>
        </Window>
    );
};
