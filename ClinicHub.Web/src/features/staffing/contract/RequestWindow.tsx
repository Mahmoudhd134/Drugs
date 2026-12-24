import type {FC} from "react";
import {useTranslation} from "react-i18next";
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
    /** «تم», or «لم يتم»: its button and every other way of closing the window. */
    onAnswer: (answer: RequestAnswer) => void;
};

/** The window that does what a request asks. For now its name, «تم» and «لم يتم», for each of the six kinds. */
export const RequestWindow: FC<RequestWindowProps> = ({open, request, onAnswer}) => {
    const {t} = useTranslation();
    const staffId = useSignedInStaffId();
    const once = useOneAnswer(open);
    const answer = (done: boolean) => once(() => onAnswer({done, by: staffId, at: new Date().toISOString()}));
    return (
        <Window
            open={open}
            onClose={() => answer(false)}
            title={request.name}
            leave={t("staffing.request.notDone")}
            act={{label: t("staffing.request.done"), records: true, onPress: () => answer(true)}}
        >
            {null}
        </Window>
    );
};
