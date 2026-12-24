/*
 * The leave check `useUnsavedGuard` registers (contract § 3.8): "Edit template clinic" and logging out change the session first,
 * and a changed session is a forced move, which nothing blocks.
 */
export {confirmLeave, registerLeaveCheck} from "../../utils/leaveCheck.ts";

/**
 * Whether the blocker stops a navigation: unsaved changes, the same session context as when the guard mounted (another one
 * is a forced move: session or clinic lost, nothing blocks it, TPL-249), and another path (a change of query or hash doesn't
 * leave the designer). Pure: the hook passes `currentContextKey()` and the blocker's locations.
 */
export const blocksExit = ({dirty, contextAtMount, contextNow, fromPath, toPath}: {
    dirty: boolean;
    contextAtMount: string;
    contextNow: string;
    fromPath: string;
    toPath: string;
}) => dirty && contextNow === contextAtMount && fromPath !== toPath;
