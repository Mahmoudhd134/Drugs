import {expect, test} from "../support/fixtures.ts";

test.describe("The licences of what is built in @area:ux", () => {
    test("the application's build has the file, with its packages and its fonts @UX-048", async ({request}, testInfo) => {
        test.skip(testInfo.project.name !== "ar-desktop", "one file for all");
        const response = await request.get("/THIRD-PARTY-NOTICES.txt");
        expect(response.ok()).toBe(true);
        expect(response.headers()["content-type"]).toContain("text/plain");
        const text = await response.text();
        for (const one of [/^react \d/m, /^@mui\/material \d/m, /^Fonts: .*ibm-plex/im, /Permission is hereby granted/, /SIL OPEN FONT LICENSE/i]) expect(text).toMatch(one);
    });
});
