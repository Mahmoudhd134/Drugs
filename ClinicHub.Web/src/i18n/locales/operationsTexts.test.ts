import {describe, expect, test} from "vitest";
import ar from "./ar/index.ts";
import en from "./en/index.ts";

// The states of a message and of a task: the backend's names in camel case (operations tech § "The six requests";
// the enums themselves: OperationStatesTests.cs).
const STATES = {
    sendStates: ["waiting", "sent", "delivered", "notDelivered", "tooLate", "unknown"],
    timedStates: ["waitingForItsTime", "working", "done", "noLongerNeeded", "missed", "failed"],
} as const;

describe("the states of a message and of a task @area:i18n", () => {
    test.each(["sendStates", "timedStates"] as const)("%s: its six states, each with a text of its own in Arabic and English @REQ-013", (group) => {
        for (const [texts, script] of [[en[group], /^[A-Z][a-z ]+$/], [ar[group], /^[\u0600-\u06FF ]+$/]] as const) {
            expect(Object.keys(texts).sort()).toEqual([...STATES[group]].sort());
            for (const text of Object.values(texts)) expect(text).toMatch(script);
            expect(new Set(Object.values(texts)).size).toBe(6);
        }
    });
});
