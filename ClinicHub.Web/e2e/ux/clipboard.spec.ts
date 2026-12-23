import {expect, signIn, test} from "../support/fixtures.ts";

/**
 * What the copy tests stand on: each worker has a browser of its own, and a browser has a clipboard of its own, so tests
 * running side by side can't change what another one copied.
 */
test.describe("The tests' clipboards @area:ux", () => {
    test("two browsers, as two workers have, never see each other's clipboard", async ({page, context, data, lang, isMobile, playwright, baseURL}) => {
        test.skip(lang !== "ar" || isMobile, "a check of the browser, once");
        await context.grantPermissions(["clipboard-read", "clipboard-write"]);
        await signIn(page, (await data.clinic()).owner.phone);
        await page.evaluate(() => navigator.clipboard.writeText("mine"));

        const other = await playwright.chromium.launch();
        try {
            const theirs = await other.newContext({baseURL, permissions: ["clipboard-read", "clipboard-write"]});
            const tab = await theirs.newPage();
            await tab.goto(new URL("/login", page.url()).href);
            await tab.evaluate(() => navigator.clipboard.writeText("theirs"));
            expect(await tab.evaluate(() => navigator.clipboard.readText())).toBe("theirs");
        } finally {
            await other.close();
        }

        await page.bringToFront();
        expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("mine");
    });
});
