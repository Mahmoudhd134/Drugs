import {describe, expect, test} from "vitest";
import fixtureText from "../../../../tests/fixtures/permissions.json?raw";
import {PERMISSIONS} from "./permissions.ts";

// The agreed keys (docs/features/foundation/tech.md "Features, permissions, words"): the same file is checked against the
// backend's catalog by AgreedPermissionsTests, so the two copies can't drift.
const agreed = JSON.parse(fixtureText) as {keys: string[]};

describe("the web app's copy of the permission keys @area:access", () => {
    test("it is the backend's, order included @ACT-006", () => {
        expect(agreed.keys).toHaveLength(46);
        expect(Object.values(PERMISSIONS).flatMap(resource => Object.values(resource) as string[])).toEqual(agreed.keys);
    });

    test("each key stands under its resource and action @ACT-006", () => {
        for (const [resource, actions] of Object.entries(PERMISSIONS))
            for (const [action, key] of Object.entries(actions)) expect(key).toBe(`${resource}.${action}`);
    });
});
