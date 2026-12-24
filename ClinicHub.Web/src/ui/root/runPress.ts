import type {Outcome} from "../types.ts";

const unexpected = (error: unknown): "notDone" => {
    reportError(error);
    return "notDone";
};

/** Runs an act, for every part. It never throws and its promise never fails. */
export const runPress = <T extends Outcome>(onPress: () => T | Promise<T>): T | "notDone" | Promise<T | "notDone"> => {
    try {
        const answer = onPress();
        return answer instanceof Promise ? answer.catch(unexpected) : answer;
    } catch (error) {
        return unexpected(error);
    }
};
