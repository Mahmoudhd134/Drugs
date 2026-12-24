import fs from "node:fs";
import {expect, signIn, signInSuperAdmin, test} from "../support/fixtures.ts";
import {onlyOnce, openPart, openScene, settle, SIZES, UI_TEXTS} from "../support/gallery.ts";
import {changesWith, expectUntouchedByParts} from "../support/untouched.ts";

const fixed = JSON.parse(fs.readFileSync(new URL("../../src/ui/theme/fixed.json", import.meta.url), "utf8")) as Record<"light" | "dark" | "both" | "tablet" | "phone", Record<string, string>>;

test.describe("Values: in force under the parts' root @area:ux", () => {
    onlyOnce();

    test("night, tablet and phone values inside it, none outside, and the call the same day and night @LOOK-012", async ({page}) => {
        await openPart(page, "button", {look: "nabd"});
        const valuesOf = (selector: string, names: string[]) => page.evaluate(({selector, names}) => {
            const style = getComputedStyle(document.querySelector(selector)!);
            return Object.fromEntries(names.map(name => [name, style.getPropertyValue(`--${name}`).trim()
                // The build writes #ffffff as #fff
                .replace(/^#(.)(.)(.)$/, "#$1$1$2$2$3$3")]));
        }, {selector, names});
        const sizes = {computer: {}, tablet: fixed.tablet, phone: fixed.phone};
        for (const colorScheme of ["light", "dark"] as const) {
            await page.emulateMedia({colorScheme});
            for (const [size, own] of Object.entries(sizes) as [keyof typeof sizes, Record<string, string>][]) {
                await page.setViewportSize(SIZES[size]);
                const wanted = {...fixed.both, ...fixed.light, ...(colorScheme === "dark" ? fixed.dark : {}), ...own};
                // Names with one plain value: the browser writes the others its own way
                const plain = Object.fromEntries(Object.entries(wanted).filter(([, value]) => /^#[0-9a-f]{6}$|^\d+px$/.test(value)));
                expect(await valuesOf("[data-clinic-ui]", Object.keys(plain)), `${colorScheme}, ${size}`).toEqual(plain);
            }
            expect(await valuesOf("[data-clinic-ui]", ["main"])).toEqual({main: {light: "#6e113a", dark: "#e6c8d0"}[colorScheme]});
            for (const outside of ["html", "body"])
                expect(await valuesOf(outside, ["main", "danger", "space-4"]), outside).toEqual({main: "", danger: "", "space-4": ""});
            expect(await page.evaluate(() => getComputedStyle(document.documentElement).colorScheme)).toBe("normal");
        }
    });

    for (const [size, edge, inside, beyond] of [["tablet", 1099, fixed.tablet, fixed.both], ["phone", 767, fixed.phone, fixed.tablet]] as const)
        test(`the ${size}'s values begin at ${edge} px @LOOK-012`, async ({page}) => {
            await openPart(page, "button");
            const name = size === "tablet" ? "target" : "bar-height";
            const read = () => page.evaluate(name => getComputedStyle(document.querySelector("[data-clinic-ui]")!).getPropertyValue(`--${name}`).trim(), name);
            await page.setViewportSize({width: edge, height: 700});
            expect(await read()).toBe(inside[name]);
            await page.setViewportSize({width: edge + 1, height: 700});
            expect(await read()).toBe(beyond[name] ?? fixed.both[name]);
        });

    for (const [look, family] of [["nasim", "Readex Pro"], ["nabd", "Rubik"]] as const)
        test(`${look} is written in ${family}, from the app's own files @LOOK-013`, async ({page, baseURL}) => {
            const asked: string[] = [];
            page.on("request", request => asked.push(request.url()));
            await openPart(page, "button", {look});
            const loaded = await page.evaluate(() => [...document.fonts].filter(font => font.status === "loaded").map(font => font.family.replace(/["']/g, "")));
            expect([...new Set(loaded)]).toEqual([family]);
            // Its Arabic and its Latin letters: a word of each in its own width, not the fallback's
            for (const word of ["عيادة", "Clinic"])
                expect(await page.evaluate(({word, family}) => document.fonts.load(`16px "${family}"`, word).then(faces => faces.length), {word, family}), word).toBeGreaterThan(0);
            expect(await page.evaluate(() => getComputedStyle(document.querySelector("[data-clinic-ui] button")!).fontFamily)).toContain(family);
            expect(asked.filter(url => !url.startsWith(baseURL!) && !url.startsWith("data:"))).toEqual([]);
        });

    test("a window that was open leaves the document as it was @LOOK-045", async ({page}) => {
        await openScene(page, "Window");
        const outside = () => page.evaluate(() => {
            const attributes = (element: Element) => [...element.attributes].filter(({value}) => value !== "").map(({name, value}) => `${name}=${value}`).sort();
            const root = document.documentElement;
            return {
                html: attributes(root), body: attributes(document.body), scroll: [root.scrollTop, root.scrollWidth], overflow: [getComputedStyle(root).overflow, getComputedStyle(document.body).overflow],
                head: [...document.head.children].map(({tagName}) => tagName).sort(), beside: [...document.body.children].map(({tagName, id}) => `${tagName}#${id}`),
            };
        });
        const before = await outside();
        const opener = page.getByRole("button", {name: "احجز لمنى", exact: true});
        await opener.click();
        const dialog = page.getByRole("dialog");
        await expect(dialog).toBeVisible();
        await settle(page);
        await dialog.getByRole("button", {name: UI_TEXTS.ar.notNow, exact: true}).click();
        await expect(dialog).toBeHidden();
        await settle(page);
        await expect.poll(outside).toEqual(before);
    });
});

test.describe("Today's pages beside the parts' css @area:ux", () => {
    test("sign-in and the clinic choice don't change @LOOK-044", async ({page, data}) => {
        await page.goto("/login");
        await expect(page.getByRole("textbox").first()).toBeVisible();
        await expectUntouchedByParts(page, "sign-in");

        const [one, two] = [await data.clinic(), await data.clinic()];
        const {phone} = await data.staff(one);
        await data.staff(two, {phone});
        await signIn(page, phone, "asIs", "/select-clinic");
        await expect(page.getByText(two.name, {exact: true})).toBeVisible();
        await expectUntouchedByParts(page, "the clinic choice");
    });

    test("the clinics list, a new clinic and a clinic's tabs don't change @LOOK-044", async ({page, data, t}) => {
        const clinic = await data.clinic();
        await signInSuperAdmin(page, "/admin");
        await expect(page.getByRole("row").nth(1)).toBeVisible();
        await expectUntouchedByParts(page, "the clinics list");
        await page.goto("/admin/clinics/new");
        await expect(page.getByRole("textbox").first()).toBeVisible();
        await expectUntouchedByParts(page, "a new clinic");
        for (const tab of [t.tabOverview, t.tabRoles, t.tabStaff]) {
            await page.goto(`/admin/clinics/${clinic.id}`);
            const chosen = page.getByRole("tab", {name: tab, exact: true});
            await chosen.click();
            await expect(chosen).toHaveAttribute("aria-selected", "true");
            await expect(page.getByRole("progressbar")).toHaveCount(0);
            await expectUntouchedByParts(page, tab);
        }
    });

    test("the comparison sees values that reach the whole page @LOOK-044", async ({page}) => {
        await page.goto("/login");
        await expect(page.getByRole("textbox").first()).toBeVisible();
        expect(await changesWith(page, {css: ":root { color-scheme: light dark; }"})).not.toEqual([]);
        expect(await changesWith(page, {css: "@media (min-width: 1px) { button { letter-spacing: 1px; } }"})).not.toEqual([]);
        expect(await changesWith(page, {css: "main, form { margin-block-start: 7px; }"})).not.toEqual([]);
        expect(await changesWith(page, {css: ":root { --main: red; }"})).toEqual([]);
    });
});
