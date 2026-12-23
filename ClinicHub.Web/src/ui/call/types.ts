import type {ReactNode} from "react";
import type {Act} from "../types.ts";

export type DoctorCallProps = {
    /** The oldest call; `null`: none. */
    call: { id: string | number; number: number; name: string; doctor: string } | null;
    /** Calls after it. */
    more?: number;
    /** The same act, with the same words, as the button on the person's line. */
    act: Act;
    onNoReply: Act["onPress"];
};
export type CalledLineProps = {
    /** The person on this line is the one called. */
    called: boolean;
    children: ReactNode;
};
