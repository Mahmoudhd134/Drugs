import AxeBuilder from "@axe-core/playwright";
import type {Page} from "@playwright/test";
import {expect, test} from "../support/fixtures.ts";
import {colorOf, focusWalk, GALLERY_PARTS, type GalleryPart, type GallerySettings, onlyOnce, openExample, openPart, openScene, settle, SIZES, tell} from "../support/gallery.ts";
import type {GalleryPage} from "../support/galleryPage.ts";
import type {Lang} from "../support/texts.ts";

type State = { name: string; show: (settings?: GallerySettings) => Promise<void> };
type Role = "dialog" | "complementary" | "menu";

/** These open over the page or fill it, so each of their examples is looked at alone, and open. */
const ALONE: Partial<Record<GalleryPart, Role | "page">> = {window: "dialog", panel: "complementary", menu: "menu", tooltip: "page", frame: "page", page: "page", booking: "page"};

/** Parts with many examples are looked at in several tests, side by side: every nth example each. */
const SHARES: Partial<Record<GalleryPart, number>> = {window: 2, panel: 2, menu: 2, frame: 5};
const SWEEPS = GALLERY_PARTS.flatMap(part => Array.from({length: SHARES[part] ?? 1}, (_, share) =>
    ({part, share, title: SHARES[part] ? `${part}, ${share + 1} of ${SHARES[part]}` : part})));

/** An example that isn't open yet is opened by the first button of its page. */
const opened = async (page: Page, role: Role, name: string) => {
    const part = page.getByRole(role).filter({visible: true});
    if (await part.count() === 0) {
        const inPage = page.locator("main button");
        await (role === "menu" ? page.locator("[aria-haspopup=menu]") : await inPage.count() > 0 ? inPage : page.locator("[data-clinic-ui] button")).first().click();
    }
    await expect(part.first(), `${name}: open, by itself or by its first button`).toBeVisible();
};

/** What a part's page has to show: all its examples at once, or one after another. */
const statesOf = async (page: Page, part: GalleryPart, share: number): Promise<State[]> => {
    const how = ALONE[part];
    const calm = async () => settle(page);
    if (!how) return [{name: part, show: async settings => {
        await openPart(page, part, settings);
        await calm();
    }}];
    await openPart(page, part);
    const titles = await page.locator("section[aria-label]:has(> h2[dir=ltr])").evaluateAll(all => all.map(e => e.getAttribute("aria-label")!));
    expect(titles.length, `${part} has examples`).toBeGreaterThan(0);
    return titles.filter((_, index) => index % (SHARES[part] ?? 1) === share).map(title => ({name: `${part}: ${title}`, show: async settings => {
        await openExample(page, part, title, settings);
        if (how !== "page") await opened(page, how, title);
        if (part === "tooltip") await page.keyboard.press("Tab");
        await calm();
    }}));
};

const LANGS: Lang[] = ["ar", "en"];
const setLook = (page: Page, look: string) => page.evaluate(name => {
    for (const root of document.querySelectorAll("[data-clinic-ui]")) root.setAttribute("data-clinic-ui", name);
}, look);

const axe = async (page: Page, onlyColours: boolean) => {
    // The stops round an open menu that send the focus on at once: focusFaults sees one that keeps it
    const builder = new AxeBuilder({page}).exclude("[data-base-ui-focus-guard]");
    const {violations} = await (onlyColours ? builder.withRules(["color-contrast", "link-in-text-block"]) : builder.withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])).analyze();
    return violations.flatMap(({id, nodes}) => nodes.map(node => `${id}: ${node.target.join(" ")} ${node.html.slice(0, 120)}`));
};
const layout = (page: Page) => page.evaluate(() => window.gallery.layoutFaults());
/** Runs a check and puts where it was in front of what it found. */
const collector = () => {
    const faults: string[] = [];
    return {faults, add: (where: string, found: string[]) => faults.push(...found.map(fault => `${where} · ${fault}`))};
};

const resize = async (page: Page, size: { width: number; height: number }) => {
    await page.setViewportSize(size);
    await page.evaluate(() => window.gallery.frames());
    await settle(page);
};

type Rows = ReturnType<GalleryPage["rows"]>;
type Kid = Rows[string]["kids"][number];
const beside = (a: Kid, b: Kid) => Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > Math.min(a.bottom - a.top, b.bottom - b.top) / 2
    && (a.end <= b.start + 1 || b.end <= a.start + 1);
/** What stands side by side in both languages has the same order from the start side. */
const compareRows = (arabic: Rows, english: Rows) => {
    const faults: string[] = [];
    let compared = 0;
    for (const [path, {name, kids}] of Object.entries(arabic)) {
        const other = english[path]?.kids;
        if (other?.length !== kids.length) continue;
        for (let i = 0; i < kids.length; i++) {
            for (let j = i + 1; j < kids.length; j++) {
                if (!beside(kids[i], kids[j]) || !beside(other[i], other[j])) continue;
                compared++;
                if ((kids[i].start < kids[j].start) !== (other[i].start < other[j].start)) faults.push(`${name}: its children ${i + 1} and ${j + 1}`);
            }
        }
    }
    return {faults, compared};
};

/** The bar's search is there as an icon when the words take its room. */
const inIcon = (control: string, now: string[]) => control.startsWith("combobox") && now.some(one => /^button «(ابحث|Search)/.test(one));

/** Text spacing of WCAG 1.4.12; Arabic letters are joined and have no space between them. */
const SPACING = `[data-clinic-ui] * { line-height: 1.5 !important; word-spacing: .16em !important; }
    [data-clinic-ui][lang=en] * { letter-spacing: .12em !important; } [data-clinic-ui] p { margin-block-end: 2em !important; }`;

/** Lists and calendars that open, whatever the other examples show open. */
const OPENERS = [
    {scene: "Lists in every corner", open: (page: Page) => page.getByRole("combobox").first().click(), role: "listbox"},
    {scene: "Menus in every corner", open: (page: Page) => page.locator("[aria-haspopup=menu]").first().click(), role: "menu"},
    {scene: "Calendar anywhere", open: (page: Page) => page.getByText(/^(يوم آخر|Another day)$/).click(), role: "grid"},
] as const;

test.describe("Parts: every part in every state @area:ux", () => {
    onlyOnce();
    // The check at the end of every test would look again at what these looked at
    test.afterEach(({page}) => page.goto("about:blank"));

    for (const {part, share, title} of SWEEPS) {
        test(`${title}: axe finds nothing in Arabic and English, by day and night, in both looks @PART-001`, async ({page}) => {
            await page.setViewportSize(SIZES.computer);
            const {faults, add} = collector();
            for (const {name, show} of await statesOf(page, part, share)) {
                await page.emulateMedia({colorScheme: "light"});
                await show({lang: "ar"});
                add(`${name}, ar, day, nasim`, await axe(page, false));
                // The looks and the night change colours and nothing else
                for (const [look, colorScheme] of [["nabd", "light"], ["nasim", "dark"]] as const) {
                    await setLook(page, look);
                    await page.emulateMedia({colorScheme});
                    await settle(page);
                    add(`${name}, ar, ${colorScheme}, ${look}`, await axe(page, true));
                }
                await show({lang: "en", look: "nabd"});
                add(`${name}, en, dark, nabd`, await axe(page, false));
            }
            expect(faults, "axe").toEqual([]);
        });

        test(`${title}: at 320 to 1366 px, at 200% and with the person's own text spacing nothing is cut, lost or too small to press @PART-002 @PART-003 @PART-006`, async ({page}) => {
            const {faults, add} = collector();
            for (const {name, show} of await statesOf(page, part, share)) {
                for (const lang of LANGS) {
                    await page.setViewportSize(SIZES.computer);
                    await show({lang});
                    for (const [look, size] of [["nasim", "computer"], ["nasim", "tablet"], ["nasim", "phone"], ["nasim", "small"], ["nabd", "small"], ["nabd", "phone"], ["nabd", "tablet"], ["nabd", "computer"]] as const) {
                        await setLook(page, look);
                        await resize(page, SIZES[size]);
                        const where = `${name}, ${lang}, ${look}, ${SIZES[size].width} px`;
                        add(where, await layout(page));
                        add(where, await page.evaluate(least => window.gallery.smallTargets(least), size === "computer" ? 32 : 44));
                    }
                    // A page at 200% has half the width and half the height
                    await resize(page, {width: 683, height: 325});
                    add(`${name}, ${lang}, 200%`, await layout(page));
                    for (const size of ["phone", "computer"] as const) {
                        await resize(page, SIZES[size]);
                        const names = () => page.evaluate(() => window.gallery.controlNames());
                        const before = await names();
                        const style = await page.addStyleTag({content: SPACING});
                        await resize(page, SIZES[size]);
                        const after = await names();
                        add(`${name}, ${lang}, text spacing, ${SIZES[size].width} px`, [...await layout(page), ...before.filter(one => !after.includes(one) && !((part === "frame" || part === "page") && inIcon(one, after))).map(one => `${one} is lost`)]);
                        await style.evaluate(e => (e as Element).remove());
                    }
                }
            }
            expect(faults, "layout").toEqual([]);
        });

        test(`${title}: Tab goes in reading order, shows its ring, and nothing covers it @PART-004`, async ({page}) => {
            const {faults, add} = collector();
            for (const {name, show} of await statesOf(page, part, share)) {
                for (const [lang, size] of [["ar", "computer"], ["en", "phone"]] as const) {
                    await page.setViewportSize(SIZES[size]);
                    await show({lang});
                    add(`${name}, ${lang}, ${SIZES[size].width} px`, (await focusWalk(page)).faults);
                }
            }
            expect(faults, "focus").toEqual([]);
        });

        test(`${title}: Arabic and English are mirrored, and a text twice as long wraps with its letters whole @PART-007 @PART-008`, async ({page}) => {
            const {faults, add} = collector();
            let compared = 0;
            for (const {name, show} of await statesOf(page, part, share)) {
                const rows: Partial<Record<Lang, Rows>> = {};
                for (const lang of LANGS) {
                    await page.setViewportSize(SIZES.computer);
                    await show({lang});
                    rows[lang] = await page.evaluate(() => window.gallery.rows());
                    await page.evaluate(() => window.gallery.doubleTexts());
                    for (const size of ["computer", "phone"] as const) {
                        // The bar has one row on the computer: how it makes room is PART-161 and PART-213
                        if (size === "computer" && (part === "frame" || part === "page" || part === "booking")) continue;
                        await resize(page, SIZES[size]);
                        const where = `${name}, ${lang}, twice as long, ${SIZES[size].width} px`;
                        add(where, await layout(page));
                        add(where, await page.evaluate(() => window.gallery.tightArabic()));
                    }
                }
                const mirrored = compareRows(rows.ar!, rows.en!);
                compared += mirrored.compared;
                add(`${name}, not mirrored`, mirrored.faults);
            }
            expect(faults, "both languages").toEqual([]);
            // The others may show one word alone
            if (!["mark", "count", "tooltip", "placeholder"].includes(part)) expect(compared, "things side by side were compared").toBeGreaterThan(0);
        });
    }

    test("lists, menus and calendars that are open: axe, sizes and widths @PART-001 @PART-002 @PART-003", async ({page}) => {
        const {faults, add} = collector();
        for (const {scene, open, role} of OPENERS) {
            for (const [lang, size, colorScheme] of [["ar", "computer", "light"], ["en", "computer", "dark"], ["ar", "small", "dark"], ["en", "phone", "light"]] as const) {
                await page.setViewportSize(SIZES[size]);
                await page.emulateMedia({colorScheme});
                await openScene(page, scene, {lang, look: size === "computer" ? "nasim" : "nabd"});
                await open(page);
                await expect(page.getByRole(role).first(), `${scene}: open`).toBeVisible();
                await settle(page);
                const where = `${scene}, ${lang}, ${size}, ${colorScheme}`;
                add(where, await axe(page, false));
                add(where, await layout(page));
                add(where, await page.evaluate(least => window.gallery.smallTargets(least), size === "computer" ? 32 : 44));
            }
        }
        expect(faults, "open lists").toEqual([]);
    });

    for (const [scene, size] of [["Page", "computer"], ["Page", "phone"], ["Page with a panel", "computer"], ["Page with a panel", "phone"], ["Page with a call", "phone"], ["Page without internet", "phone"]] as const) {
        test(`${scene.toLowerCase()}, longer than the ${size}: the focus is never under a strip, a button row or a bar @PART-004`, async ({page}) => {
            await page.setViewportSize(SIZES[size]);
            await openScene(page, scene);
            await settle(page);
            const {stops, faults} = await focusWalk(page);
            expect(faults, "focus").toEqual([]);
            expect(stops, "Tab went through the page").toBeGreaterThan(12);
        });
    }

    test("the ring has the colour of its area, and a title that gets the focus shows none @PART-005", async ({page}) => {
        await page.setViewportSize(SIZES.computer);
        for (const colorScheme of ["light", "dark"] as const) {
            await page.emulateMedia({colorScheme});
            await openScene(page, "Page with a call");
            await settle(page);
            for (const [area, name, target] of [
                ["the page", "focus", page.getByRole("main").getByRole("button").first()],
                ["the bar", "bar-focus", page.getByRole("banner").getByRole("link").first()],
                ["the call", "on-call", page.getByRole("button", {name: "لا رد"})],
            ] as const) {
                // The last thing pressed was a key, so a focus set by the script is a keyboard's
                await page.keyboard.press("Tab");
                await target.focus();
                await expect.poll(() => page.evaluate(() => window.gallery.ring()), {message: `the ring in ${area}, ${colorScheme}`}).toBe(await colorOf(page, name));
            }
        }
        await openScene(page, "Window");
        await page.keyboard.press("Tab");
        await page.keyboard.press("Enter");
        const windowTitle = page.getByRole("dialog").getByRole("heading", {name: "احجز لمنى؟"});
        await expect(windowTitle, "the window's title has the focus").toBeFocused();
        expect(await page.evaluate(() => window.gallery.ring()), "and no ring").toBeNull();

        await openScene(page, "Page");
        await page.keyboard.press("Tab");
        await tell(page, {panel: "read"});
        const panelTitle = page.getByRole("complementary", {name: "علي حسن"}).getByRole("heading", {name: "علي حسن"});
        await expect(panelTitle, "the panel's title has the focus").toBeFocused();
        expect(await page.evaluate(() => window.gallery.ring()), "and no ring").toBeNull();
    });

    test("the back arrow turns with the language; clock, check, phone and search don't @PART-008", async ({page}) => {
        const shapes: Record<string, Record<string, { x: number; y: number; weight: number }[]>> = {};
        for (const lang of LANGS) {
            await openScene(page, "Icons", {lang});
            shapes[lang] = {back: await page.getByRole("link", {name: "الموظفون"}).locator("svg").evaluate(e => window.gallery.iconShape(e))};
            for (const name of ["clock", "check", "phone", "search"])
                shapes[lang][name] = await page.locator(`[data-icon=${name}] svg`).evaluate(e => window.gallery.iconShape(e));
        }
        // An arrow has more of its lines on the side of its tip
        const leansTo = (points: { x: number; weight: number }[]) => Math.sign(points.reduce((sum, {x, weight}) => sum + x * weight, 0));
        expect(leansTo(shapes.ar.back), "in Arabic back points to the right").toBe(1);
        expect(leansTo(shapes.en.back), "in English to the left").toBe(-1);
        for (const name of ["clock", "check", "phone", "search"]) {
            const difference = Math.max(...shapes.ar[name].map((point, index) => Math.hypot(point.x - shapes.en[name][index].x, point.y - shapes.en[name][index].y)));
            expect(difference, `${name} is drawn the same in both`).toBeLessThan(.05);
        }
    });

    const MIXED = ["دواء أ 500", "0100 000 0184", "+100"];
    /** Arabic letters go to the left and stand right of the number; a number goes to the right. */
    const inOrder = (letters: { letter: string; x: number }[]) => {
        const arabic = letters.filter(({letter}) => /[\u0621-\u064A]/.test(letter));
        const number = letters.filter(({letter}) => /[\d+]/.test(letter));
        return arabic.every((one, i) => i === 0 || one.x < arabic[i - 1].x) && number.every((one, i) => i === 0 || one.x > number[i - 1].x)
            && (arabic.length === 0 || number.at(-1)!.x < arabic.at(-1)!.x);
    };
    const shown = (letters: { letter: string; x: number }[]) => [...letters].sort((a, b) => a.x - b.x).map(({letter}) => letter).join("");
    for (const lang of LANGS) {
        test(`mixed text keeps the order of its characters in every part, ${lang} @PART-009`, async ({page}) => {
            const faults: string[] = [];
            const check = async (text: string, what: string, selector: string, least = 1) => {
                const places = await page.locator(selector).evaluateAll((all, wanted) => all.map(e => window.gallery.charactersOf(e, wanted)), text);
                const found = places.flat();
                if (found.length < least) faults.push(`${what}: «${text}» is there ${found.length} times, not ${least}`);
                for (const letters of found) if (!inOrder(letters)) faults.push(`${what}: «${text}» reads «${shown(letters)}» from left to right`);
            };
            await page.setViewportSize(SIZES.computer);
            await openScene(page, "Mixed text", {lang});
            const parts = await page.locator("[data-takes]").evaluateAll(all => all.map(e => e.getAttribute("data-takes")!));
            for (const text of MIXED) {
                await tell(page, {text});
                await expect(page.locator("[data-takes=BackButton]")).toContainText(text.slice(0, 4));
                for (const part of parts) if (part !== "Count" || text === MIXED[0]) await check(text, part, `[data-takes="${part}"]`);
            }
            // The title, the act and the leaving button
            await openScene(page, "Mixed text in a window", {lang});
            for (const text of MIXED) {
                await tell(page, {text});
                await expect(page.getByRole("dialog").getByRole("heading")).toContainText(text.slice(0, 4));
                await check(text, "Window", "[role=dialog]", 3);
            }
            await openScene(page, "Mixed text in a frame", {lang});
            for (const text of MIXED) {
                await tell(page, {text, called: false});
                await expect(page.getByRole("main")).toContainText(text.slice(0, 4));
                // The clinic, the destination and the person; the title and the facts; the panel's title and its way back
                await check(text, "the bar", "header, [role=banner]", 3);
                await check(text, "PageTop", "main, [role=main]", 2);
                await check(text, "Panel", "aside, [role=complementary]", 2);
                await tell(page, {called: true});
                await expect(page.getByRole("button", {name: /^(لا رد|No reply)$/})).toBeVisible();
                await check(text, "the bar with a call", "header, [role=banner]", 4);
            }
            expect(faults, "the order of the characters").toEqual([]);

            await openScene(page, "Mixed text", {lang});
            const phone = page.getByTestId("phone");
            const field = phone.getByRole("textbox", {name: "الهاتف", exact: true});
            await expect(field, "a phone number reads left to right").toHaveCSS("direction", "ltr");
            expect(lang === "ar" ? ["right", "end"] : ["left", "start"], "and starts at the start side").toContain(await field.evaluate(e => getComputedStyle(e).textAlign));
            const [label, value] = await phone.evaluate(e => ["هاتف للقراءة", "0100 000 0184"].map(text => {
                const letters = window.gallery.charactersOf(e, text)[0].map(({x}) => x);
                return {left: Math.min(...letters), right: Math.max(...letters)};
            }));
            expect(Math.abs(lang === "ar" ? label.right - value.right : label.left - value.left), "read only, it starts under its label").toBeLessThan(6);
        });
    }

    test("a phone number stays on one line in every part, wherever the line ends @PART-211", async ({page}) => {
        const PHONE = "0100 000 0184";
        const LEADS = {ar: ["رقم", "رقم الموبايل", "رقم موبايل المريض", "رقم موبايل المريض الجديد", "رقم موبايل المريض الجديد هو"], en: ["Call", "Call him on", "Call the patient on", "Call the new patient on", "Call the new patient today on"]};
        const broken: string[] = [];
        await page.setViewportSize(SIZES.small);
        for (const lang of LANGS) {
            await openScene(page, "Mixed text", {lang});
            for (const lead of LEADS[lang]) {
                await tell(page, {text: `${lead} ${PHONE}`});
                await expect(page.locator("[data-takes=BackButton]")).toContainText(lead);
                const lines = await page.locator("[data-takes]").evaluateAll((all, phone) => all.flatMap(part => window.gallery.texts(part).flatMap(node => {
                    const at = node.data.indexOf(phone);
                    if (at < 0) return [];
                    const range = document.createRange();
                    range.setStart(node, at);
                    range.setEnd(node, at + phone.length);
                    return [{part: part.getAttribute("data-takes")!, lines: new Set([...range.getClientRects()].filter(({width}) => width > 0).map(({top}) => Math.round(top))).size}];
                })), PHONE);
                expect(lines.length, `${lead}: the parts with the number`).toBeGreaterThanOrEqual(15);
                broken.push(...lines.filter(({lines}) => lines !== 1).map(({part}) => `${part}: ${lead} ${PHONE}`));
            }
        }
        expect(broken, "broken over lines").toEqual([]);
    });

    test("with reduced motion windows, panels, menus, results, calls and the working mark don't move @PART-011", async ({page}) => {
        await page.emulateMedia({reducedMotion: "reduce"});
        for (const size of ["computer", "phone"] as const) {
            await page.setViewportSize(SIZES[size]);
            const still = async (what: string, act: () => Promise<unknown>, arrived: () => Promise<unknown>) => {
                await page.evaluate(() => window.gallery.watchMovement());
                await act();
                await arrived();
                expect(await page.evaluate(() => new Promise<string[]>(done => {
                    let frames = 0;
                    const step = () => ++frames < 10 ? requestAnimationFrame(step) : done(window.gallery.movements());
                    requestAnimationFrame(step);
                })), `${what}, ${size}`).toEqual([]);
            };
            await openScene(page, "Page");
            await still("a call", () => tell(page, {call: "person"}), () => expect(page.getByText("مطلوب الآن").filter({visible: true}).first()).toBeVisible());
            await still("a result", () => tell(page, {call: "", result: true}), () => expect(page.getByRole("button", {name: "تراجع"})).toBeVisible());
            await still("a panel", () => tell(page, {result: false, panel: "read"}), () => expect(page.getByRole("complementary", {name: "علي حسن"})).toBeVisible());
            await openScene(page, "Tall menu");
            await still("a menu", () => page.locator("[aria-haspopup=menu]").click(), () => expect(page.getByRole("menu")).toBeVisible());
            await openScene(page, "Window");
            await still("a window", () => page.getByRole("button", {name: "احجز لمنى"}).click(), () => expect(page.getByRole("dialog")).toBeVisible());
            await openScene(page, "Buttons of every kind", {answer: "never"});
            const button = page.getByRole("button", {name: "أدخل علي حسن"});
            await still("the working mark", () => button.click(), () => expect(button).toHaveAttribute("aria-busy", "true"));
        }
    });
});
