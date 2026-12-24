import type {Page} from "@playwright/test";
import {expect, test} from "../support/fixtures.ts";
import {expectOnTop, fromStart, logOf, onlyOnce, openExample, openScene, rectOf, setKeyboard, settle, SIZES, tell, type Rect, UI_TEXTS} from "../support/gallery.ts";
import type {Lang} from "../support/texts.ts";

const bar = (page: Page) => page.getByRole("banner");
const END_BUTTONS = {ar: ["مشكلة أو طلب", "اقفل أو بدّل"], en: ["Problem or request", "Lock or switch user"]} as const;
const barButton = (page: Page, name: string) => bar(page).getByRole("button", {name, exact: true});
/** Whether a button of the bar shows its words; as an icon it has them for a screen reader alone. */
const hasWords = (page: Page, name: string) => barButton(page, name).evaluate(e => window.gallery.texts(e).length > 0);
/** The same words seen anywhere but on a button: a tooltip. */
const tooltips = (page: Page, name: string) =>
    page.evaluate(words => window.gallery.texts().filter(node => node.data.trim() === words && !node.parentElement!.closest("button")).length, name);
/** What gave way in the bar at this width. */
const barState = async (page: Page, lang: Lang) => ({
    search: await bar(page).getByRole("combobox").isVisible() ? "field" : "icon",
    ends: await Promise.all(END_BUTTONS[lang].map(async name => await hasWords(page, name) ? "words" : "icon")),
});
const goTo = async (page: Page, width: number) => {
    await page.setViewportSize({width, height: 650});
    await page.evaluate(() => window.gallery.frames());
};
/** 60 letters each. */
const LONG_CLINIC = {
    ar: "عيادة الدكتورة منى عبد الرحمن الشافعي للعيون والأسنان والجلد",
    en: "The Clinic of Doctor Nemat Abdelrahman for Eyes, Skin, Teeth",
};

test.describe("Parts: the frame @area:ux", () => {
    onlyOnce();

    for (const [size, width] of [["computer", 1366], ["phone", 390]] as const)
        test(`no internet and something left open, ${width} px: a strip each, in its own place, apart @PART-188`, async ({page}) => {
            await page.setViewportSize(SIZES[size]);
            await openExample(page, "page", "Whole page, offline");
            await settle(page);
            const [offline, left] = [page.getByText("لا يوجد إنترنت. ما تضغطه الآن لا يُسجَّل.", {exact: true}), page.getByText("إضافة لم تكتمل: سارة", {exact: true})];
            await expectOnTop(offline, "the strip of no internet");
            await expectOnTop(left, "the return strip");
            const [bar, above, below, title] = [await rectOf(page.getByRole("banner")), await rectOf(offline), await rectOf(left), await rectOf(page.getByRole("heading", {level: 1}))];
            expect(above.top, "under the bar").toBeGreaterThanOrEqual(bar.bottom - 1);
            expect(above.bottom, "apart").toBeLessThanOrEqual(below.top);
            if (size === "computer") {
                expect(below.bottom, "the return strip is over the page").toBeLessThanOrEqual(title.top);
                return;
            }
            expect(below.top, "the return strip is under the page").toBeGreaterThan(title.bottom);
            expect(below.bottom, "and over the main button").toBeLessThanOrEqual((await rectOf(page.getByRole("button", {name: "أضف موظفًا", exact: true}))).top + 1);
        });


    for (const lang of ["ar", "en"] as Lang[]) {
        test(`the bell's badge is at its outer upper corner, over a quarter of the icon at most, ${lang} @PART-073`, async ({page}) => {
            await page.setViewportSize(SIZES.computer);
            await openScene(page, "Page", {lang});
            for (const [waiting, words] of [[1, "1"], [12, "12"], [120, "99+"]] as const) {
                await tell(page, {waiting});
                const bell = bar(page).getByRole("button", {name: UI_TEXTS[lang].bell});
                const badge = bell.getByText(words, {exact: true});
                await expect(badge, `${words}: the badge`).toBeVisible();
                const [icon, mark] = [await rectOf(bell.locator("svg")), await rectOf(badge)];
                const side = (rect: Rect) => fromStart(rect, lang, SIZES.computer.width);
                const over = Math.max(0, Math.min(icon.right, mark.right) - Math.max(icon.left, mark.left)) * Math.max(0, Math.min(icon.bottom, mark.bottom) - Math.max(icon.top, mark.top));
                expect(over, `${words}: it touches the icon`).toBeGreaterThan(0);
                expect(over / (icon.width * icon.height), `${words}: over a quarter at most`).toBeLessThanOrEqual(.25);
                expect((mark.top + mark.bottom) / 2, `${words}: at the top`).toBeLessThan((icon.top + icon.bottom) / 2);
                expect(side(mark).end, `${words}: past the end side`).toBeGreaterThan(side(icon).end);
                expect(side(mark).start, `${words}: not over the start side`).toBeGreaterThan((side(icon).start + side(icon).end) / 2 - .5);
            }
        });

        test(`from 1366 down to 1100 px the search becomes an icon, then the buttons at the end, and no destination is cut, ${lang} @PART-161`, async ({page}) => {
            await page.setViewportSize(SIZES.computer);
            await openScene(page, "Page", {lang});
            await tell(page, {destinations: 6});
            const search = bar(page).getByRole("combobox", {name: "ابحث عن مريض"});
            const links = bar(page).getByRole("link", {name: /^(اليوم|المرضى|إعداد العيادة|الحجوزات القادمة|التقارير|الأوراق)$/});
            let shrunk = false;
            const gone = new Set<string>();
            for (let width = 1366; width >= 1100; width -= 38) {
                await page.setViewportSize({width, height: 650});
                await expect(links, `${width} px: every destination`).toHaveCount(6);
                await expect.poll(() => page.evaluate(() => window.gallery.layoutFaults()), {message: `${width} px: nothing is cut`}).toEqual([]);
                for (const link of await links.all()) {
                    await expectOnTop(link, `${width} px: a destination`);
                    expect(await link.evaluate(e => Math.max(...window.gallery.texts(e).map(node => window.gallery.linesOf(node)))), `${width} px: its words on one line`).toBe(1);
                }
                const field = await search.isVisible();
                if (!field) await expectOnTop(bar(page).getByRole("button", {name: /ابحث|Search/}), `${width} px: the search's icon`);
                expect(field && shrunk, `${width} px: once an icon, it stays one`).toBe(false);
                shrunk ||= !field;
                for (const name of END_BUTTONS[lang]) {
                    await expectOnTop(barButton(page, name), `${width} px: «${name}»`);
                    const words = await hasWords(page, name);
                    expect(words || !field, `${width} px: «${name}» doesn't give way before the search`).toBe(true);
                    expect(words && gone.has(name), `${width} px: once an icon, «${name}» stays one`).toBe(false);
                    if (!words) gone.add(name);
                }
            }
            expect(shrunk, "at 1100 px the search is an icon").toBe(true);
            expect([...gone].sort(), "and so are the buttons at the end").toEqual([...END_BUTTONS[lang]].sort());
        });

        test(`with five destinations the bar stays one row: the search becomes an icon first, and opens from it, ${lang} @PART-198`, async ({page}) => {
            const [search, icon, person] = lang === "ar" ? ["الاسم أو الموبايل أو رقم الملف", "ابحث", "علي حسن"] : ["Name, mobile or file number", "Search", "Ali Hassan"];
            const widths = [1440, 1366, 1280, 1180, 1140, 1100];
            const links = bar(page).getByRole("navigation").getByRole("link");
            const field = bar(page).getByRole("combobox", {name: search});
            const button = bar(page).getByRole("button", {name: icon, exact: true});
            const linesOf = (all: Element[]) => all.map(e => Math.max(...window.gallery.texts(e).map(node => window.gallery.linesOf(node))));
            const expectOneRow = async (where: string) => {
                await expect(links, `${where}: every destination`).toHaveCount(5);
                await expect.poll(async () => new Set(await links.evaluateAll(all => all.map(e => Math.round(e.getBoundingClientRect().top)))).size, {message: `${where}: the destinations in one row`}).toBe(1);
                expect(await links.evaluateAll(linesOf), `${where}: each on one line`).toEqual([1, 1, 1, 1, 1]);
                for (const link of await links.all()) await expectOnTop(link, `${where}: a destination`);
                expect((await rectOf(bar(page))).height, `${where}: the bar is as high as ever`).toBe(60);
            };
            await page.setViewportSize({width: 1440, height: 650});
            await openExample(page, "frame", "Five destinations", {lang});
            for (const width of widths) {
                await page.setViewportSize({width, height: 650});
                await expect.poll(() => page.evaluate(() => window.gallery.layoutFaults()), {message: `${width} px: nothing is cut`}).toEqual([]);
                await expectOneRow(`${width} px`);
                // An icon has no words that are seen
                expect((await bar(page).getByRole("button").filter({visible: true}).evaluateAll(linesOf)).filter(lines => lines > 1), `${width} px: no words of a button wrap`).toEqual([]);
                if (!await field.isVisible()) await expectOnTop(button, `${width} px: the search's icon`);
            }
            await expect(field, "at 1100 px it is an icon").toBeHidden();
            await button.click();
            await expect(field, "which opens the search").toBeFocused();
            await expectOnTop(field, "the search");
            await page.keyboard.type(person.slice(0, 3));
            await page.getByRole("option").filter({hasText: person}).click();
            await expect.poll(() => logOf(page), {message: "and finds a person"}).toEqual(["choose 1"]);

            // The call takes the end of the bar, or lies under it
            for (const width of widths) {
                await page.setViewportSize({width, height: 650});
                await openExample(page, "frame", "Five destinations, called", {lang});
                await settle(page);
                await expectOneRow(`${width} px, called`);
                for (const name of lang === "ar" ? ["أدخل علي", "لا رد"] : ["Send Ali in", "No reply"])
                    await expectOnTop(page.getByRole("button", {name, exact: true}), `${width} px: «${name}» of the call`);
            }
        });

        test(`the search gives way first, then the buttons at the bar's end, which keep their names and do the same, ${lang} @PART-213`, async ({page}) => {
            const [report, lock] = END_BUTTONS[lang];
            const field = bar(page).getByRole("combobox");
            await page.setViewportSize({width: 1440, height: 650});
            await openExample(page, "frame", "Five destinations", {lang});
            const early: number[] = [];
            for (let width = 1440; width >= 1100; width -= 20) {
                await page.setViewportSize({width, height: 650});
                await expect.poll(() => page.evaluate(() => window.gallery.layoutFaults()), {message: `${width} px: nothing is cut`}).toEqual([]);
                for (const name of [report, lock]) {
                    await expectOnTop(barButton(page, name), `${width} px: «${name}» by its whole name`);
                    if (await field.isVisible() && !await hasWords(page, name)) early.push(width);
                }
            }
            expect(early, "an end button lost its words while the search was still a field").toEqual([]);
            // The English words don't fit beside five destinations at 1100 px
            if (lang === "ar") return;
            for (const name of [report, lock]) {
                expect(await hasWords(page, name), `«${name}» is an icon`).toBe(false);
                await expect(barButton(page, name).locator("svg"), `«${name}» has its icon`).toBeVisible();
            }
            await barButton(page, lock).click();
            await expect.poll(() => logOf(page), {message: "it does the same"}).toEqual(["lock"]);
        });

        test(`as icons the buttons at the bar's end have a tooltip with their words, by mouse and by keyboard; as words they have none, ${lang} @PART-214`, async ({page}) => {
            await page.clock.install({time: new Date("2026-12-23T18:00:00")});
            for (const [width, destinations, isIcon] of [[1100, 6, true], [1440, 3, false]] as const) {
                await page.setViewportSize({width, height: 650});
                await openScene(page, "Page", {lang});
                await tell(page, {destinations});
                for (const name of END_BUTTONS[lang]) {
                    const where = `${width} px, «${name}»`;
                    await expect.poll(() => hasWords(page, name), {message: `${where}: ${isIcon ? "an icon" : "words"}`}).toBe(!isIcon);
                    expect(await tooltips(page, name), `${where}: at rest`).toBe(0);
                    await barButton(page, name).hover();
                    // Longer than any tooltip waits
                    await page.clock.runFor(3_000);
                    await expect.poll(() => tooltips(page, name), {message: `${where}: by mouse`}).toBe(isIcon ? 1 : 0);
                    await page.mouse.move(400, 500);
                    await page.clock.runFor(3_000);
                    await expect.poll(() => tooltips(page, name), {message: `${where}: the mouse left`}).toBe(0);
                    // The last thing pressed was a key, so a focus set by the script is a keyboard's
                    await page.keyboard.press("Tab");
                    await barButton(page, name).focus();
                    await page.clock.runFor(3_000);
                    await expect.poll(() => tooltips(page, name), {message: `${where}: by keyboard`}).toBe(isIcon ? 1 : 0);
                    await page.keyboard.press("Tab");
                    await page.clock.runFor(3_000);
                }
            }
        });

        test(`at every width round a change the bar is the same, whether the window was wider or narrower before, ${lang} @PART-215`, async ({page}) => {
            await page.setViewportSize({width: 1440, height: 650});
            await openScene(page, "Page", {lang});
            await tell(page, {destinations: 6});
            const at = async (width: number) => {
                await goTo(page, width);
                return JSON.stringify(await barState(page, lang));
            };
            const borders: number[] = [];
            let last = await at(1600);
            for (let width = 1580; width >= 1100; width -= 20) {
                const now = await at(width);
                if (now !== last) borders.push(width);
                last = now;
            }
            expect(borders.length, "the search and the buttons changed, each at its width").toBeGreaterThanOrEqual(2);
            const differ: string[] = [];
            for (const border of borders) {
                for (let width = border; width <= border + 20; width++) {
                    await goTo(page, 1600);
                    const fromWider = await at(width);
                    await goTo(page, 1100);
                    const fromNarrower = await at(width);
                    if (fromWider !== fromNarrower) differ.push(`${width} px: ${fromWider}, ${fromNarrower}`);
                }
            }
            expect(differ).toEqual([]);
        });

        test(`a call that was there when the page opened leaves a tight bar as if it had never been there and moves nothing under it, ${lang} @PART-218`, async ({page}) => {
            const seen = async () => ({
                ...await barState(page, lang),
                height: (await rectOf(bar(page))).height,
                rows: await bar(page).getByRole("navigation").getByRole("link").evaluateAll(all => all.map(e => Math.round(e.getBoundingClientRect().top))),
            });
            const title = async () => (await rectOf(page.getByRole("heading", {level: 1}))).top;
            for (const width of [1366, 1180, 1100]) {
                await page.setViewportSize({width, height: 650});
                await openScene(page, "Page", {lang});
                await tell(page, {destinations: 6});
                await settle(page);
                const without = await seen();
                await openScene(page, "Full page with a call", {lang});
                await expect(page.getByRole("button", {name: "أدخل علي", exact: true})).toBeVisible();
                await settle(page);
                const before = await title();
                await tell(page, {call: ""});
                await expect(page.getByRole("button", {name: "أدخل علي", exact: true})).toBeHidden();
                await settle(page);
                await expect.poll(seen, {message: `${width} px`}).toEqual(without);
                expect(await title(), `${width} px: the page stays where it was`).toBe(before);
                expect(await page.evaluate(() => window.gallery.layoutFaults()), `${width} px: nothing is cut`).toEqual([]);
            }
        });

        test(`in the phone's bottom bar the icons stand on one line, whatever the words under them take, ${lang} @PART-207`, async ({page}) => {
            const navigation = page.getByRole("navigation", {name: UI_TEXTS[lang].menu, exact: true}).filter({visible: true});
            const more = page.getByRole("button", {name: UI_TEXTS[lang].more, exact: true}).filter({visible: true});
            const spots = navigation.getByRole("link").filter({visible: true}).or(more);
            const lines = new Set<number>();
            for (const size of ["phone", "small"] as const) {
                await page.setViewportSize(SIZES[size]);
                await openExample(page, "frame", "Five destinations", {lang});
                await expect(spots, `${size}: four destinations and «${UI_TEXTS[lang].more}»`).toHaveCount(5);
                const tops = await spots.evaluateAll(all => all.map(e => e.querySelector("svg")!.getBoundingClientRect().top));
                expect(Math.max(...tops) - Math.min(...tops), `${size}: the icons`).toBeLessThanOrEqual(1);
                for (const count of await spots.evaluateAll(all => all.map(e => Math.max(...window.gallery.texts(e).map(node => window.gallery.linesOf(node)))))) lines.add(count);
            }
            expect([...lines].sort(), "some words took one line and some two").toEqual([1, 2]);
        });

        test(`with a clinic's name of 60 letters at 320 px the search and the bell are whole, ${lang} @PART-167`, async ({page}) => {
            await page.setViewportSize(SIZES.small);
            await openScene(page, "Page", {lang});
            await tell(page, {clinic: LONG_CLINIC[lang]});
            await expect(bar(page)).toContainText(LONG_CLINIC[lang].slice(0, 12));
            await expectOnTop(bar(page).getByRole("button", {name: /ابحث|Search/}), "the search");
            await expectOnTop(bar(page).getByRole("button", {name: UI_TEXTS[lang].bell}), "the bell");
            expect(await page.evaluate(() => document.documentElement.scrollWidth), "nothing scrolls sideways").toBeLessThanOrEqual(320);
        });
    }

    test("the destinations are in the bar on the computer and in the bottom bar below 1100 px, never in both @PART-160 @PART-162", async ({page}) => {
        const words = ["اليوم", "المرضى", "إعداد العيادة", "الحجوزات القادمة", "التقارير", "الأوراق"];
        const navigation = page.getByRole("navigation", {name: UI_TEXTS.ar.menu, exact: true}).filter({visible: true});
        const more = page.getByRole("button", {name: UI_TEXTS.ar.more, exact: true}).filter({visible: true});
        for (const width of [1366, 1100, 1099, 768, 390, 320]) {
            await page.setViewportSize({width, height: 700});
            for (const count of [3, 4, 5, 6]) {
                await openScene(page, "Page");
                await tell(page, {destinations: count});
                const where = `${width} px, ${count} destinations`;
                const below = width < 1100;
                await expect(navigation, `${where}: one navigation shows`).toHaveCount(1);
                const links = navigation.getByRole("link").filter({visible: true});
                await expect(links, `${where}: the destinations it shows`).toHaveText(words.slice(0, below ? Math.min(count, 4) : count));
                await expect(page.locator("[aria-current=page]").filter({visible: true}), `${where}: the open one, once`).toHaveCount(1);
                const [top, bar] = [(await rectOf(links.first())).top, await rectOf(page.getByRole("banner"))];
                if (below) expect(top, `${where}: at the bottom`).toBeGreaterThan(600);
                else expect(top, `${where}: in the bar`).toBeLessThan(bar.bottom);
                await expect(more, `${where}: «المزيد»`).toHaveCount(below ? 1 : 0);
                if (!below || count < 5) continue;
                await more.click();
                for (const word of words.slice(4, count)) await expect(page.getByRole("menuitem", {name: word}), `${where}: ${word} is in the menu`).toBeVisible();
                await page.keyboard.press("Escape");
                await expect(page.getByRole("menu")).toHaveCount(0);
            }
        }
    });

    test("the bottom bar hides while the on-screen keyboard is open, and comes back @PART-163", async ({page}) => {
        await page.setViewportSize(SIZES.phone);
        await openScene(page, "Page");
        const destination = page.getByRole("link", {name: "المرضى", exact: true}).filter({visible: true});
        const more = page.getByRole("button", {name: "المزيد", exact: true});
        await expect(destination).toHaveCount(1);
        await expect(more).toBeVisible();
        await page.getByRole("textbox", {name: "ملاحظة سارة محمود"}).click();
        await setKeyboard(page, true);
        await expect(destination, "hidden with the keyboard").toHaveCount(0);
        await expect(more).toBeHidden();
        await setKeyboard(page, false);
        await expect(destination, "back after it").toHaveCount(1);
        await expect(more).toBeVisible();
    });

    test("on the phone the last lines can be scrolled clear of the bottom bar @PART-002", async ({page}) => {
        for (const size of ["phone", "small"] as const) {
            await page.setViewportSize(SIZES[size]);
            await openScene(page, "Page");
            await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
            for (const name of ["وليد شريف", "سلمى حاتم"]) {
                await expectOnTop(page.getByRole("main").getByText(name, {exact: true}), `${size}: ${name}`);
                await expectOnTop(page.getByRole("button", {name: `افتح ${name}`, exact: true}), `${size}: the button of ${name}`);
            }
        }
    });

    test("the first Tab offers the content, and Enter goes past the bar @PART-164", async ({page}) => {
        for (const [size, lang] of [["computer", "ar"], ["phone", "en"]] as const) {
            await page.setViewportSize(SIZES[size]);
            await openScene(page, "Page", {lang});
            const skip = page.getByRole("link", {name: UI_TEXTS[lang].skip, exact: true});
            await page.keyboard.press("Tab");
            await expect(skip, `${size}: the first stop`).toBeFocused();
            await expectOnTop(skip, `${size}: the link`);
            await page.keyboard.press("Enter");
            await expect.poll(() => page.getByRole("main").evaluate(e => e.contains(document.activeElement)), {message: `${size}: the focus is in the content`}).toBe(true);
            if (await page.getByRole("main").evaluate(e => e === document.activeElement || !document.activeElement!.matches("button,a,input"))) await page.keyboard.press("Tab");
            await expect(page.getByRole("button", {name: "حجز جديد"}), `${size}: then its first control`).toBeFocused();
        }
    });

    test("a logo on its way, one that has come and one that failed: the clinic's name has the same place, and nothing moves @PART-166", async ({page}) => {
        const answers: Record<string, { contentType: string; body: string }> = {
            picture: {contentType: "image/svg+xml", body: `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><path d="M0 0h80v80H0z"/></svg>`},
            // An answer that is no picture
            broken: {contentType: "image/png", body: "no picture"},
        };
        const asked: Record<string, () => void> = {};
        await page.route("**/logo-*.png", async route => {
            const [, which] = /logo-(\w+)\.png/.exec(route.request().url())!;
            await new Promise<void>(answer => { asked[which] = answer; });
            await route.fulfill({status: 200, ...answers[which]});
        });
        for (const size of ["computer", "phone"] as const) {
            await page.setViewportSize(SIZES[size]);
            await openScene(page, "Page");
            const letter = bar(page).getByText("ن", {exact: true});
            const name = bar(page).getByText("عيادة النور", {exact: true});
            const picture = bar(page).locator("img");
            await expect(letter, "no logo: the letter").toBeVisible();
            const apart = (await rectOf(letter)).left - (await rectOf(name)).right;

            await tell(page, {logo: "/__harness/ui/logo-picture.png"});
            await expect(letter, "its place is empty while it is on its way").toHaveCount(0);
            await expect(picture).toBeHidden();
            const words = await rectOf(name);
            for (const which of ["picture", "broken"]) {
                await tell(page, {logo: `/__harness/ui/logo-${which}.png`});
                await expect.poll(() => which in asked, {message: `${which} is asked for`}).toBe(true);
                expect(await rectOf(name), `${size}, ${which}: on its way`).toEqual(words);
                await page.evaluate(() => window.gallery.watchStill("main *, header *, [role=banner] *"));
                asked[which]();
                delete asked[which];
                if (which === "picture") await expect(picture).toBeVisible();
                else await expect(letter, "it failed: the letter").toBeVisible();
                expect(await rectOf(name), `${size}, ${which}: the name didn't move`).toEqual(words);
                expect(await page.evaluate(() => window.gallery.movedSince()), `${size}, ${which}: nor did the page`).toEqual([]);
            }
            await expect(picture).toHaveCount(0);
            expect((await rectOf(letter)).left - words.right, `${size}: the letter stands beside the name, as without a logo`).toBeCloseTo(apart, 0);
        }
    });
});
