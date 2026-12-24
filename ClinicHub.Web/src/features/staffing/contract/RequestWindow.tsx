import type {FC} from "react";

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
export const RequestWindow: FC<RequestWindowProps> = () => null;
