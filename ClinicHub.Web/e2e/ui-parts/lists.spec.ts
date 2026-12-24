import type {Page} from "@playwright/test";
import {expect, test} from "../support/fixtures.ts";
import {colorOf, expectInside, expectOnTop, logOf, nextPress, onlyOnce, openExample, openScene, rectOf, settle, SIZES} from "../support/gallery.ts";
import type {Lang} from "../support/texts.ts";

type Press = (x: number, y: number) => Promise<void>;
const middleOf = async (locator: Parameters<typeof rectOf>[0]) => {
    const {left, right, top, bottom} = await rectOf(locator);
    return [(left + right) / 2, (top + bottom) / 2] as const;
};
const openWindowWithAList = async (page: Page) => {
    await openExample(page, "window", "With a list, a day and a menu");
    await page.getByRole("button", {name: "انقل الحجز", exact: true}).click();
    const dialog = page.getByRole("dialog", {name: "نقل حجز منى"});
    await expect(dialog).toBeVisible();
    await settle(page);
    return {dialog, act: dialog.getByRole("button", {name: "انقل الحجز", exact: true})};
};
/** In a window: on its button, and beside the window, where a press would close it. */
const expectListOnlyCloses = async (page: Page, press: Press) => {
    const {dialog, act} = await openWindowWithAList(page);
    const beside = [(await rectOf(dialog)).left + 20, (await rectOf(dialog)).top / 2] as const;
    for (const [x, y] of [await middleOf(act), beside]) {
        await press(...await middleOf(dialog.getByRole("combobox", {name: /^السبب/})));
        const list = page.getByRole("listbox");
        await expect(list).toBeVisible();
        await settle(page);
        const {left, right, top, bottom} = await rectOf(list);
        expect(x > left && x < right && y > top && y < bottom, "the press isn't on the list").toBe(false);
        await press(x, y);
        await expect(list, "the list closes").toBeHidden();
        await settle(page);
        await expect(dialog, "the window stays").toBeVisible();
        expect(await logOf(page), "and nothing is pressed").toEqual([]);
    }
    await nextPress(page);
    await press(...await middleOf(act));
    await expect.poll(() => logOf(page), {message: "the next press acts"}).toEqual(["act", "done"]);
};

const LEAVING = [["appears", "Error that appears on leaving"], ["goes", "Error that goes on leaving"]] as const;
/** The field has the focus; in the second scene what is typed makes it right. */
const openLeaving = async (page: Page, scene: string) => {
    await openScene(page, scene);
    const field = page.getByRole("textbox", {name: "السبب"});
    await field.click();
    if (scene.includes("goes")) await field.fill("مسافر يومين");
    await settle(page);
    return page.getByRole("button", {name: "احفظ", exact: true});
};

test.describe("Parts: choices, menus and calendars @area:ux", () => {
    onlyOnce();

    for (const [name, key] of [["Enter", "Enter"], ["Space", " "]] as const) {
        test(`${name} held on a field that opens a list opens it and chooses nothing; held on an option it is chosen once and the list stays closed @PART-245`, async ({page}) => {
            await openScene(page, "Lists in every corner");
            const field = page.getByRole("combobox", {name: "قائمة 1", exact: true});
            const list = page.getByRole("listbox");
            // Down again without up is what a held key sends; as slow as a keyboard does it, so that the list comes and goes meanwhile
            const hold = async () => {
                for (let i = 0; i < 20; i++) {
                    await page.keyboard.down(key);
                    await page.waitForTimeout(40);
                }
            };
            await field.focus();
            // Space presses a button when it is released, so the list is looked at then
            await hold();
            await page.keyboard.up(key);
            await settle(page);
            await expect(list, "the list is open").toBeVisible();
            await expect(field, "nothing is chosen").toHaveText("اختر");
            await page.keyboard.press("End");
            await expect(page.getByRole("option", {name: "تقرير", exact: true})).toBeFocused();
            await hold();
            await page.keyboard.up(key);
            await settle(page);
            await expect(list, "the list is closed, and doesn't open again").toBeHidden();
            await expect(field).toHaveText("تقرير");
        });
    }

    for (const [what, scene] of LEAVING)
        test(`an error that ${what} when the field is left doesn't lose the press on the button under it @PART-197`, async ({page}) => {
            const save = await openLeaving(page, scene);
            await page.mouse.move(...await middleOf(save));
            await page.mouse.down();
            // The hand is slower than the page: what the leaving changes is drawn before the button is let go
            await settle(page);
            await page.mouse.up();
            await expect.poll(() => logOf(page)).toEqual(["saved"]);
            await settle(page);
            await expect(page.getByText("اكتب السبب.", {exact: true}), "the field was looked at").toHaveCount(what === "appears" ? 1 : 0);
        });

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
                    // It may stand where the one before was pressed
                    await nextPress(page);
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

    test("an item under the pointer has its own tint: the dangerous one that of danger; a pressed one shows it @PART-204", async ({page}) => {
        await openExample(page, "menu", "With words");
        await page.locator("[aria-haspopup=menu]").click();
        const colourOf = (name: RegExp) => page.getByRole("menuitem", {name}).evaluate(e => getComputedStyle(e).backgroundColor);
        const [tint, danger] = [await colorOf(page, "main-soft"), await colorOf(page, "danger-soft")];
        await page.getByRole("menuitem", {name: /^ألغِ الحجز/}).hover();
        await expect.poll(() => colourOf(/^ألغِ الحجز/), {message: "the dangerous one"}).toBe(danger);
        await page.getByRole("menuitem", {name: /^اطبع الموعد/}).hover();
        await expect.poll(() => colourOf(/^اطبع الموعد/), {message: "another"}).toBe(tint);
        await expect.poll(() => colourOf(/^ألغِ الحجز/), {message: "the dangerous one when the pointer left it"}).not.toBe(danger);
        await page.mouse.down();
        await expect.poll(() => colourOf(/^اطبع الموعد/), {message: "while it is pressed"}).not.toBe(tint);
        await page.mouse.up();
        await expect.poll(() => logOf(page)).toEqual(["print"]);
    });

    test("a dangerous item shows that it is pressed, not only that the pointer is on it @PART-219", async ({page}) => {
        await openExample(page, "menu", "With words");
        await page.locator("[aria-haspopup=menu]").click();
        const item = page.getByRole("menuitem", {name: /^ألغِ الحجز/});
        const look = () => item.evaluate(e => [e, ...e.querySelectorAll("*")].map(one => {
            const {backgroundColor, color, borderColor, outline, boxShadow, opacity, filter, scale, transform, textDecoration} = getComputedStyle(one);
            return [backgroundColor, color, borderColor, outline, boxShadow, opacity, filter, scale, transform, textDecoration].join();
        }).join("; "));
        await item.hover();
        const tint = await colorOf(page, "danger-soft");
        await expect.poll(() => item.evaluate(e => getComputedStyle(e).backgroundColor), {message: "under the pointer"}).toBe(tint);
        await settle(page);
        const hovered = await look();
        await page.mouse.down();
        await expect.poll(look, {message: "while it is pressed"}).not.toBe(hovered);
    });

    test("with the system's own colours the chosen option and the state of a switch are seen @PART-205", async ({page}) => {
        await page.emulateMedia({forcedColors: "active"});
        const fillOf = (role: "radio" | "switch", name: string) => page.getByRole(role, {name, exact: true}).evaluate(e => {
            const [box, inside] = [getComputedStyle(e), e.firstElementChild && getComputedStyle(e.firstElementChild)];
            return {box: box.backgroundColor, inside: inside?.backgroundColor};
        });
        await openScene(page, "Choice");
        await page.getByText("إعادة", {exact: true}).click();
        await page.mouse.move(0, 0);
        await expect.poll(async () => (await fillOf("radio", "إعادة")).box !== (await fillOf("radio", "كشف")).box, {message: "the chosen option's mark is filled"}).toBe(true);
        const states = [];
        for (const example of ["Switch", "Switch on"]) {
            await openExample(page, "field", example);
            const state = await fillOf("switch", "الحجز بالتليفون");
            expect(state.inside, `${example}: its thumb isn't lost in it`).not.toBe(state.box);
            states.push(state);
        }
        expect(states[1].box, "on and off differ").not.toBe(states[0].box);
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

    test("a press outside a list in a window only closes the list @PART-088", async ({page}) => {
        await page.setViewportSize(SIZES.computer);
        await expectListOnlyCloses(page, (x, y) => page.mouse.click(x, y));
    });

    test("a press outside the results of a search closes them and does what it was meant to @PART-089", async ({page}) => {
        await page.setViewportSize(SIZES.computer);
        await openScene(page, "Page");
        await page.getByRole("combobox", {name: "ابحث عن مريض", exact: true}).click();
        await page.keyboard.type("علي");
        await expect(page.getByRole("listbox")).toBeVisible();
        await settle(page);
        await page.mouse.click(...await middleOf(page.getByRole("link", {name: "المرضى", exact: true}).first()));
        await expect.poll(() => logOf(page)).toEqual(["?patients"]);
        await expect(page.getByRole("listbox")).toBeHidden();
    });

    test("a press outside the month leaves it open and does what it was meant to @PART-089", async ({page}) => {
        await page.setViewportSize(SIZES.computer);
        const {dialog, act} = await openWindowWithAList(page);
        await dialog.getByText("يوم آخر", {exact: true}).click();
        await expect(dialog.getByRole("grid")).toBeVisible();
        await settle(page);
        await page.mouse.click(...await middleOf(dialog.getByRole("heading", {name: "نقل حجز منى"})));
        await settle(page);
        await expect(dialog.getByRole("grid"), "it is part of the page").toBeVisible();
        await act.click();
        await expect.poll(() => logOf(page)).toEqual(["act", "done"]);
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

test.describe("Parts: menus and lists by touch @area:ux", () => {
    onlyOnce("ar-phone");

    for (const [what, scene] of LEAVING)
        test(`by touch an error that ${what} when the field is left doesn't lose the press either @PART-197`, async ({page}) => {
            const save = await openLeaving(page, scene);
            await page.touchscreen.tap(...await middleOf(save));
            await expect.poll(() => logOf(page)).toEqual(["saved"]);
        });

    test("a touch outside a list in a window only closes the list @PART-088", async ({page}) => {
        await expectListOnlyCloses(page, (x, y) => page.touchscreen.tap(x, y));
    });

    test("a touch outside a menu only closes it @PART-083", async ({page}) => {
        await openScene(page, "Page with a menu");
        const button = page.getByRole("button", {name: "حجز جديد", exact: true});
        await page.locator("main [aria-haspopup=menu]").tap();
        await expect(page.getByRole("menu")).toBeVisible();
        await settle(page);
        await page.touchscreen.tap(...await middleOf(button));
        await expect(page.getByRole("menu")).toHaveCount(0);
        expect(await logOf(page)).toEqual([]);
        await nextPress(page);
        await button.tap();
        await expect.poll(() => logOf(page), {message: "the next touch acts"}).toEqual(["new"]);
    });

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
