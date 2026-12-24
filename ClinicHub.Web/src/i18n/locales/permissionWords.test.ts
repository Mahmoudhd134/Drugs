import {describe, expect, test} from "vitest";
import fixtureText from "../../../../tests/fixtures/permissions.json?raw";
import ar from "./ar/index.ts";
import en from "./en/index.ts";

// docs/features/foundation/tech.md "Features, permissions, words": a word reads as its one key, but for the three older ones.
const {words} = JSON.parse(fixtureText) as {words: {group: string; keys: string[]}[]};

const OLDER_WORDS: Record<string, string> = {
    "drugs.list": "managesDrugs",
    "protocols.list": "managesProtocols",
    "prescriptions.create": "writesPrescriptions",
};
const FEATURES = [
    "base", "payments", "messages", "onlineBooking", "patientPage", "formBuilder", "services", "staffAndPermissions", "printoutDesigner",
    "ownerReports", "doctorShares", "sessionPackages", "branches", "clinicLook",
];

const TEXTS = [
    ...words.map(({keys}) => keys[0] in OLDER_WORDS ? `permissionWords.${OLDER_WORDS[keys[0]]}` : `permissions.${keys[0]}`),
    ...[...new Set(words.map(({group}) => group))].map(group => `permissionGroups.${group}`),
    ...FEATURES.map(feature => `features.${feature}`),
];

const textAt = (texts: unknown, key: string) =>
    key.split(".").reduce<unknown>((at, name) => (at as Record<string, unknown> | undefined)?.[name], texts);

describe("the words of permissions, their groups and the features @area:access", () => {
    test.each([["en", en], ["ar", ar]])("%s: each has its text, and no two are equal @ACT-005", (_language, texts) => {
        expect(TEXTS).toHaveLength(35 + 6 + 14);
        const byText = new Map<string, string>();
        for (const key of TEXTS) {
            const text = textAt(texts, key);
            expect(text, key).toBeTypeOf("string");
            expect((text as string).trim(), key).not.toBe("");
            expect(byText.get(text as string), `${key} reads as another`).toBeUndefined();
            byText.set(text as string, key);
        }
    });
});
