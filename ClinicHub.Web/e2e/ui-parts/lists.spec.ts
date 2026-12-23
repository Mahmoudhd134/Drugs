import {expect, test} from "../support/fixtures.ts";
import {colorOf, expectInside, expectOnTop, logOf, onlyOnce, openScene, rectOf, settle, SIZES} from "../support/gallery.ts";
import type {Lang} from "../support/texts.ts";

test.describe("Parts: choices, menus and calendars @area:ux", () => {
    onlyOnce();

    test("a chosen option has a filled mark, the main edge and its tint @PART-051", async ({page}) => {
        for (const colorScheme of ["light", "dark"] as const) {
            await page.emulateMedia({colorScheme});
            await openScene(page, "Choice");
            const [main, tint] = [await colorOf(page, "main"), await colorOf(page, "main-soft-strong")];
            /** The option's own box: whether it has the edge and the tint of a chosen one, and what is filled or drawn in it. */
            const look = (name: string) => page.getByRole("radio", {name, exact: true}).evaluate((radio, {main, tint}) => {
                const boxes: Element[] = [];
                for (let e: Element | null = radio; e && e.getAttribute("role") !== "radiogroup" && boxes.length < 4; e = e.parentElement)
                    if (e === radio || e.querySelectorAll("[role=radio]").length === 1) boxes.push(e);
                const box = boxes.at(-1)!;
                const inside = [box, ...box.querySelectorAll("*")];
                const styles = inside.flatMap(e => [getComputedStyle(e), getComputedStyle(e, "::before"), getComputedStyle(e, "::after")]);
                return {
                    edge: boxes.some(e => getComputedStyle(e).borderTopColor === main && parseFloat(getComputedStyle(e).borderTopWidth) > 0),
                    tint: boxes.some(e => getComputedStyle(e).backgroundColor === tint),
                    mark: styles.some(style => style.content !== "none" && style.backgroundColor === main)
                        || [...box.querySelectorAll("svg")].some(svg => window.gallery.visible(svg)),
                };
            }, {main, tint});
            await page.getByText("إعادة", {exact: true}).click();
            await expect(page.getByRole("radio", {name: "إعادة", exact: true})).toBeChecked();
            await page.mouse.move(0, 0);
            await expect.poll(() => look("إعادة"), {message: `the chosen, ${colorScheme}`}).toEqual({edge: true, tint: true, mark: true});
            await expect.poll(() => look("كشف"), {message: `another, ${colorScheme}`}).toEqual({edge: false, tint: false, mark: false});
        }
    });

    for (const lang of ["ar", "en"] as Lang[]) {
        for (const size of ["small", "computer"] as const) {
            const where = `${lang}, ${SIZES[size].width} px`;
            for (const [scene, openers, role] of [["Menus in every corner", "[aria-haspopup=menu]", "menu"], ["Lists in every corner", "[role=combobox]", "listbox"]] as const) {
                test(`${scene.toLowerCase()} are whole on the screen, ${where} @PART-080`, async ({page}) => {
                    await page.setViewportSize(SIZES[size]);
                    await openScene(page, scene, {lang});
                    const buttons = page.locator(openers);
                    await expect(buttons, "one at each corner and edge").toHaveCount(8);
                    for (let index = 0; index < 8; index++) {
                        await buttons.nth(index).click();
                        const list = page.getByRole(role).filter({visible: true});
                        await expect(list).toHaveCount(1);
                        await settle(page);
                        await expectInside(page, list, `the ${role} of button ${index + 1}`);
                        await expectOnTop(list.getByRole(role === "menu" ? "menuitem" : "option").first(), `its first line, button ${index + 1}`);
                        await page.keyboard.press("Escape");
                        await expect(page.getByRole(role).filter({visible: true})).toHaveCount(0);
                    }
                });
            }

            test(`a calendar at every corner and edge is whole on the screen, ${where} @PART-080`, async ({page}) => {
                await page.setViewportSize(SIZES[size]);
                await openScene(page, "Calendar anywhere", {lang});
                for (const place of ["0 0", "0 1", "0 2", "1 0", "1 2", "2 0", "2 1", "2 2"]) {
                    await page.getByRole("combobox", {name: "place"}).selectOption(place);
                    await page.getByText(lang === "ar" ? "يوم آخر" : "Another day", {exact: true}).click();
                    const month = page.getByRole("grid");
                    await expect(month, `${place}: the month is open`).toBeVisible();
                    await settle(page);
                    await expectInside(page, month, `the month at ${place}`);
                    for (const part of await page.getByRole("spinbutton").all()) await expectInside(page, part, `the typed date at ${place}`);
                }
            });
        }
    }

    test("a menu opened by mouse has the focus on its first item @PART-082", async ({page}) => {
        await openScene(page, "Tall menu");
        await page.locator("[aria-haspopup=menu]").click();
        await expect(page.getByRole("menuitem").first()).toBeFocused();
        await page.keyboard.press("Escape");
        await expect(page.locator("[aria-haspopup=menu]")).toBeFocused();
    });

    test("a press outside a menu closes it and does nothing to what lies under the pointer @PART-083", async ({page}) => {
        await page.setViewportSize(SIZES.computer);
        await openScene(page, "Page with a menu");
        const [button, link] = [await rectOf(page.getByRole("button", {name: "حجز جديد", exact: true})), await rectOf(page.getByRole("link", {name: "المرضى", exact: true}).first())];
        for (const {left, right, top, bottom} of [button, link]) {
            await page.locator("main [aria-haspopup=menu]").click();
            await expect(page.getByRole("menu")).toBeVisible();
            await settle(page);
            await page.mouse.click((left + right) / 2, (top + bottom) / 2);
            await expect(page.getByRole("menu"), "the menu closes").toHaveCount(0);
            expect(await logOf(page), "and nothing is pressed").toEqual([]);
        }
        await page.getByRole("button", {name: "حجز جديد", exact: true}).click();
        await expect.poll(() => logOf(page), {message: "the next press acts"}).toEqual(["new"]);
    });

    test("a menu taller than the screen scrolls inside, and the arrows reach its last item @PART-081", async ({page}) => {
        for (const size of ["computer", "small"] as const) {
            await page.setViewportSize(SIZES[size]);
            await openScene(page, "Tall menu");
            await page.locator("[aria-haspopup=menu]").press("Enter");
            const items = page.getByRole("menuitem");
            await expect(items.first()).toBeFocused();
            await settle(page);
            await expectInside(page, page.getByRole("menu"), "the menu");
            for (let index = 1; index < 40; index++) await page.keyboard.press("ArrowDown");
            await expect(items.last(), "the arrows came to the last").toBeFocused();
            await expectOnTop(items.last(), "the last item");
            expect(await page.evaluate(() => scrollY), "the page stayed").toBe(0);
            await page.keyboard.press("Enter");
            await expect.poll(() => logOf(page)).toEqual(["item 40"]);
        }
    });
});

test.describe("Parts: a tall menu by touch @area:ux", () => {
    onlyOnce("ar-phone");

    test("a finger scrolls a menu taller than the screen to its last item @PART-081", async ({page}) => {
        await openScene(page, "Tall menu");
        await page.locator("[aria-haspopup=menu]").tap();
        const menu = page.getByRole("menu");
        await expect(menu).toBeVisible();
        await settle(page);
        const last = page.getByRole("menuitem").last();
        const session = await page.context().newCDPSession(page);
        const {x, y, width, height} = (await menu.boundingBox())!;
        await expect.poll(async () => {
            const finger = (type: "touchStart" | "touchMove" | "touchEnd", up = 0) => session.send("Input.dispatchTouchEvent",
                {type, touchPoints: type === "touchEnd" ? [] : [{x: x + width / 2, y: y + height * .8 - up}]});
            await finger("touchStart");
            for (let step = 1; step <= 10; step++) await finger("touchMove", height * .06 * step);
            await finger("touchEnd");
            return last.evaluate(e => window.gallery.covered(e));
        }, {message: "the last item is on the screen"}).toBeNull();
        await last.tap();
        await expect.poll(() => logOf(page)).toEqual(["item 40"]);
    });
});
