import type {Page} from "@playwright/test";
import {expect, test} from "../support/fixtures.ts";
import {colorOf, logOf, nextPress, onlyOnce, openExample, openScene, rectOf, settle, SIZES} from "../support/gallery.ts";

const START = new Date("2026-12-23T18:00:00");
const ANSWER = 600;

/** Opens a scene with the clock stopped, so that every second is counted here. */
const openStopped = async (page: Page, scene: string, wait = ANSWER) => {
    await page.clock.install({time: START});
    await page.clock.pauseAt(new Date(START.getTime() + 1_000));
    await openScene(page, scene, {wait});
};
const middleOf = async (page: Page, name: string) => {
    const {left, right, top, bottom} = await rectOf(page.getByRole("button", {name, exact: true}));
    return [(left + right) / 2, (top + bottom) / 2] as const;
};
const press = async (page: Page, [x, y]: readonly [number, number]) => {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.up();
};
/** The answer comes: from here the 3 seconds count. */
const answered = async (page: Page, sign: string) => {
    await page.clock.runFor(ANSWER);
    await expect(page.getByRole("button", {name: sign, exact: true}), "the act ended well").toBeVisible();
};

type Way = (page: Page, spot: readonly [number, number]) => Promise<void>;
/** «تفاصيل» only shows something: `wait` ms later the line's own act works, and after that one the place is deaf as always. */
const detailsThenEnter = (press: Way, wait: number) => async ({page}: { page: Page }) => {
    await page.clock.install({time: START});
    await page.clock.pauseAt(new Date(START.getTime() + 1_000));
    await openExample(page, "button", "Press guard, with details", {wait: ANSWER});
    await press(page, await middleOf(page, "تفاصيل منى سعيد"));
    await expect(page.getByText("كشف، 6:30 م")).toBeVisible();
    await page.clock.runFor(wait);
    const place = await middleOf(page, "أدخل منى سعيد، رقم 2");
    await press(page, place);
    await expect.poll(() => logOf(page), {message: "the line's act works"}).toEqual(["details 2", "send in 2"]);
    await page.clock.runFor(ANSWER);
    await expect(page.getByRole("button", {name: "أدخل منى سعيد، رقم 2", exact: true}), "the line is gone").toHaveCount(0);
    await page.clock.runFor(1_000);
    await press(page, place);
    expect(await logOf(page), "after a done act the place is deaf").toEqual(["details 2", "send in 2"]);
    await page.clock.resume();
};

test.describe("Parts: buttons @area:ux", () => {
    onlyOnce();

    for (const wait of [50, 1_000]) test(`by mouse, a line's button that only shows something leaves its other button free, ${wait} ms later @PART-246`, detailsThenEnter(press, wait));

    for (const colorScheme of ["light", "dark"] as const) {
        test(`each kind has its fill, text and edge at rest, under the pointer and pressed, ${colorScheme} @PART-021`, async ({page}) => {
            await page.emulateMedia({colorScheme});
            await openScene(page, "Buttons of every kind");
            const NONE = "rgba(0, 0, 0, 0)";
            // What the rules leave open (the hover of a danger button, a normal one's fill when pressed) isn't looked at
            const kinds: { name: string; text: string; edge: string | null; fill: string | null; hover: string | null; pressed: string | null }[] = [
                {name: "أدخل علي حسن", text: "on-main", edge: null, fill: "main", hover: "main-hover", pressed: "main-press"},
                {name: "سجّل 300 ج", text: "on-paid", edge: null, fill: "paid", hover: "paid-hover", pressed: "paid-press"},
                {name: "حجز جديد", text: "main-ink", edge: "main-edge", fill: "surface", hover: "main-soft", pressed: null},
                {name: "اعرض الكل", text: "main-ink", edge: "none", fill: null, hover: "main-soft", pressed: null},
                {name: "ألغِ الحجز", text: "danger-ink", edge: "danger-edge", fill: "surface", hover: null, pressed: null},
                {name: "ألغِ حجز منى", text: "on-danger", edge: null, fill: "danger", hover: "danger-hover", pressed: "danger-press"},
            ];
            for (const {name, text, edge, fill, hover, pressed} of kinds) {
                const button = page.getByRole("button", {name, exact: true});
                const hasFill = async (wanted: string, when: string) => expect(button, `${name}, ${when}: its fill`).toHaveCSS("background-color", wanted);
                await page.mouse.move(0, 0);
                await hasFill(fill ? await colorOf(page, fill) : NONE, "at rest");
                await expect(button, `${name}: its text`).toHaveCSS("color", await colorOf(page, text));
                const drawn = await button.evaluate(e => {
                    const {borderTopWidth, borderTopStyle, borderTopColor} = getComputedStyle(e);
                    return parseFloat(borderTopWidth) > 0 && borderTopStyle !== "none" ? borderTopColor : null;
                });
                if (edge === "none") expect([null, NONE], `${name}: no edge`).toContain(drawn);
                else if (edge) expect(drawn, `${name}: its edge`).toBe(await colorOf(page, edge));

                const {width} = await rectOf(button);
                await button.hover();
                if (hover) await hasFill(await colorOf(page, hover), "under the pointer");
                await page.mouse.down();
                if (pressed) await hasFill(await colorOf(page, pressed), "pressed");
                await expect.poll(async () => (await rectOf(button)).width, {message: `${name}, pressed: a little smaller`}).toBeLessThan(width);
                expect((await rectOf(button)).width, `${name}: only a little`).toBeGreaterThan(width * .9);
                // Let go beside it: nothing is done
                await page.mouse.move(0, 0);
                await page.mouse.up();
            }
        });
    }

    test("while the answer is on its way the label stays, a mark is there within 100 ms, and the width is the same @PART-023", async ({page}) => {
        await openScene(page, "Buttons of every kind", {answer: "never"});
        for (const name of ["أدخل علي حسن", "سجّل 300 ج", "حجز جديد", "اعرض الكل", "ألغِ الحجز", "احجز لمنى"]) {
            const button = page.getByRole("button", {name, exact: true});
            const before = await rectOf(button);
            const marked = button.evaluate(e => new Promise<number>(done => {
                const parts = e.querySelectorAll("*").length;
                const drawn = e.innerHTML;
                let start = Infinity;
                e.addEventListener("click", event => { start = event.timeStamp; }, {capture: true, once: true});
                new MutationObserver((_, observer) => {
                    if (e.getAttribute("aria-busy") !== "true" || (e.querySelectorAll("*").length <= parts && e.innerHTML === drawn)) return;
                    observer.disconnect();
                    done(performance.now() - start);
                }).observe(e, {attributes: true, childList: true, subtree: true});
            }));
            await button.click();
            expect(await marked, `${name}: the mark is there within 100 ms`).toBeLessThanOrEqual(100);
            await expect(button, `${name}: busy`).toHaveAttribute("aria-busy", "true");
            await expect(button, `${name}: its label stays`).toContainText(name);
            await page.mouse.move(0, 0);
            await expect.poll(async () => Math.abs((await rectOf(button)).width - before.width), {message: `${name}: as wide as before`}).toBeLessThanOrEqual(.5);
        }
    });

    test("words too long for one line take two, whole; many more are shown on two at least @PART-026", async ({page}) => {
        await page.setViewportSize(SIZES.small);
        await openScene(page, "Long words");
        const lines = (index: number) => page.locator("[data-clinic-ui] button").nth(index).evaluate(e =>
            Math.max(...window.gallery.texts(e).map(node => window.gallery.linesOf(node))));
        expect(await lines(0), "two lines").toBe(2);
        expect(await lines(1), "two lines or more").toBeGreaterThanOrEqual(2);
        const visibleLines = await page.locator("[data-clinic-ui] button").nth(1).evaluate(e => e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight));
        expect(visibleLines, "and room for two").toBeGreaterThanOrEqual(2);
        expect(await page.evaluate(() => window.gallery.layoutFaults()), "nothing is cut before the third line").toEqual([]);
    });

    for (const [name, key] of [["Enter", "Enter"], ["Space", " "]] as const) {
        test(`${name} held on a button whose act ends at once and leaves it there is one press @PART-244`, async ({page}) => {
            await openScene(page, "Long words");
            const button = page.getByRole("button", {name: "أنهِ زيارة مريم عبد الرحمن وأدخل علي حسن للدكتورة", exact: true});
            await button.focus();
            // Down again without up is what a held key sends
            for (let i = 0; i < 8; i++) await page.keyboard.down(key);
            await page.keyboard.up(key);
            await expect.poll(() => logOf(page)).toEqual(["two"]);
            await expect(button).toBeFocused();
            await nextPress(page);
            await page.keyboard.press(key);
            await expect.poll(() => logOf(page), {message: "released and pressed again"}).toEqual(["two", "two"]);
        });
    }

    test("the place of a line whose act ended well is deaf for 3 seconds, then its next step acts @PART-031", async ({page}) => {
        await openStopped(page, "Guarded list");
        const place = await middleOf(page, "وصل سارة محمود");
        await press(page, place);
        await answered(page, "أدخل سارة محمود");
        let now = 0;
        for (const at of [250, 600, 1500, 2900]) {
            await page.clock.runFor(at - now);
            now = at;
            await press(page, place);
            expect(await logOf(page), `pressed ${at} ms after the answer: nothing`).toEqual(["وصل سارة محمود"]);
        }
        await page.clock.runFor(100);
        await press(page, place);
        await expect.poll(() => logOf(page), {message: "at 3 seconds the next step acts"}).toEqual(["وصل سارة محمود", "أدخل سارة محمود"]);
        await page.clock.resume();
    });

    test("the line that moved under the pointer and its number are deaf for 3 seconds @PART-032", async ({page}) => {
        await openStopped(page, "Guarded list that moves");
        const place = await middleOf(page, "وصل سارة محمود");
        const number = await middleOf(page, "رقم 3");
        await press(page, place);
        await answered(page, "أدخل سارة محمود");
        const under = await middleOf(page, "وصل كريم عادل");
        expect(Math.abs(under[1] - place[1]), "another line is under the pointer").toBeLessThan(2);
        for (const wait of [250, 1250, 1400]) {
            await page.clock.runFor(wait);
            await press(page, place);
            await press(page, number);
            expect(await logOf(page), "neither its button nor its number").toEqual(["وصل سارة محمود"]);
        }
        await page.clock.runFor(100);
        await press(page, number);
        await expect.poll(() => logOf(page), {message: "after 3 seconds they act"}).toEqual(["وصل سارة محمود", "number 4"]);
        await page.clock.resume();
    });

    test("what opened under the pointer is deaf for 3 seconds @PART-032", async ({page}) => {
        await openStopped(page, "Guarded list that opens");
        const other = await middleOf(page, "وصل سارة محمود");
        await press(page, other);
        await answered(page, "افتح الملف");
        for (const wait of [250, 2650]) {
            await page.clock.runFor(wait);
            await press(page, other);
            expect(await logOf(page), "nothing").toEqual(["وصل سارة محمود"]);
        }
        await page.clock.runFor(100);
        await press(page, other);
        await expect.poll(() => logOf(page), {message: "after 3 seconds it acts"}).toEqual(["وصل سارة محمود", "opened"]);
        await page.clock.resume();
    });

    test("when the mouse leaves the line and comes back, the next step acts at once @PART-033", async ({page}) => {
        await openStopped(page, "Guarded list");
        const place = await middleOf(page, "وصل منى");
        await press(page, place);
        await answered(page, "أدخل منى");
        await page.clock.runFor(500);
        const away = await middleOf(page, "وصل ياسر فؤاد");
        await page.mouse.move(...away, {steps: 5});
        await page.mouse.move(...place, {steps: 5});
        await press(page, place);
        await expect.poll(() => logOf(page)).toEqual(["وصل منى", "أدخل منى"]);
        await page.clock.resume();
    });

    test("in one line's quiet time Tab and scrolling go on, and another line's button acts @PART-036", async ({page}) => {
        await page.setViewportSize(SIZES.computer);
        await openStopped(page, "Guarded list");
        const place = await middleOf(page, "وصل منى");
        await press(page, place);
        await answered(page, "أدخل منى");
        await page.clock.runFor(300);
        await page.keyboard.press("Tab");
        await expect(page.getByRole("button", {name: "رقم 3", exact: true}), "Tab goes to the next line").toBeFocused();
        await page.mouse.wheel(0, 120);
        await expect.poll(() => page.evaluate(() => scrollY), {message: "the wheel scrolls"}).toBeGreaterThan(0);
        await press(page, await middleOf(page, "وصل نعمة"));
        await expect.poll(() => logOf(page), {message: "another line acts"}).toEqual(["وصل منى", "وصل نعمة"]);
        await page.clock.resume();
    });

    for (const size of ["small", "computer"] as const) {
        test(`a placeholder's content comes and nothing on the page moves, ${SIZES[size].width} px @PART-075`, async ({page}) => {
            await page.setViewportSize(SIZES[size]);
            await openStopped(page, "List that loads", 5_000);
            const marks = page.getByText(/^(قبل القائمة|بعد )/);
            await expect(marks).toHaveCount(4);
            const tops = () => marks.evaluateAll(all => all.map(e => e.getBoundingClientRect().top));
            await page.clock.runFor(400);
            // Only the blocks, then with the word that joins them after 2 seconds
            await settle(page);
            const blocks = await tops();
            expect(blocks[3] - blocks[2], "the blocks of the list show").toBeGreaterThan(100);
            await page.clock.runFor(1_700);
            await settle(page);
            const withWord = await tops();
            await page.clock.runFor(2_900);
            await expect(page.getByRole("heading", {name: "مرضى اليوم"})).toBeVisible();
            const content = await tops();
            content.forEach((top, index) => {
                expect(Math.abs(top - blocks[index]), `line ${index + 1} against the blocks`).toBeLessThanOrEqual(.5);
                expect(Math.abs(top - withWord[index]), `line ${index + 1} against the blocks and their word`).toBeLessThanOrEqual(.5);
            });
            await page.clock.resume();
        });
    }
});

test.describe("Parts: buttons by touch @area:ux", () => {
    onlyOnce("ar-phone");

    for (const wait of [50, 1_000])
        test(`by touch, a line's button that only shows something leaves its other button free, ${wait} ms later @PART-246`, detailsThenEnter((page, spot) => page.touchscreen.tap(...spot), wait));

    test("by touch the line's next step never acts before 3 seconds @PART-033", async ({page}) => {
        await openStopped(page, "Guarded list");
        const place = await middleOf(page, "وصل منى");
        await page.touchscreen.tap(...place);
        await answered(page, "أدخل منى");
        await page.clock.runFor(500);
        await page.touchscreen.tap(...await middleOf(page, "رقم 6"));
        await expect.poll(() => logOf(page), {message: "another line acts"}).toEqual(["وصل منى", "number 6"]);
        for (const wait of [100, 2300]) {
            await page.clock.runFor(wait);
            await page.touchscreen.tap(...place);
            expect(await logOf(page), "touching elsewhere didn't end the quiet time").toEqual(["وصل منى", "number 6"]);
        }
        await page.clock.runFor(100);
        await page.touchscreen.tap(...place);
        await expect.poll(() => logOf(page), {message: "at 3 seconds it acts"}).toEqual(["وصل منى", "number 6", "أدخل منى"]);
        await page.clock.resume();
    });
});
