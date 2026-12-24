import type {Outcome, Press} from "../types.ts";

const unexpected = (error: unknown): Outcome => {
    reportError(error);
    return "notDone";
};

/** Runs an act, for every part. It never throws and its promise never fails. */
export const runPress = (onPress: Press): Outcome | Promise<Outcome> => {
    try {
        const answer = onPress();
        return answer instanceof Promise ? answer.catch(unexpected) : answer;
    } catch (error) {
        return unexpected(error);
    }
};
