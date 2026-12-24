import type {Act} from "../types.ts";

export type Result = {
    /** A new id is a new result: it is read out, and its «تراجع» is the only one. */
    id: string | number;
    /** `unknown`: the answer never came. It is never shown as done or as failed. */
    kind: "done" | "failed" | "unknown";
    /** What happened, in a sentence. */
    text: string;
    /** The number to call out, before the sentence. */
    number?: number;
    /** The way back; its label is «تراجع» unless said. For `failed` the same act again, «حاول مرة أخرى»; for `unknown` the one that checks, «تأكد الآن». */
    act?: Omit<Act, "label"> & { label?: string };
    /** At most two next steps. */
    next?: readonly Act[];
};
export type ResultMessageProps = {
    /** `null`: nothing to say. The part never hides a result by itself. */
    result: Result | null;
    onClose: () => void;
};
