import fs from "node:fs";
import type {Locator, Page} from "@playwright/test";
import {expect, test} from "../support/fixtures.ts";
import {expectNear, expectOnTop, onlyOnce, openExample, openScene, rectOf, settle, SIZES, tell} from "../support/gallery.ts";
import type {Lang} from "../support/texts.ts";

// The clinic's mark and the preview of a look, as the browser draws them: docs/design/ui-parts.md "The clinic's mark" and "The
// preview of a look". The look in the application: e2e/foundation/clinic-look.spec.ts.

const fixed = JSON.parse(fs.readFileSync(new URL("../../src/ui/theme/fixed.json", import.meta.url), "utf8")) as Record<"both", Record<string, string>>;

/** `rgb(…)` as `#rrggbb`. */
const hex = (colour: string) => "#" + (/^rgb\((\d+), (\d+), (\d+)\)$/.exec(colour)?.slice(1) ?? [colour]).map(part => Number(part).toString(16).padStart(2, "0")).join("");
/** WCAG 2's contrast of two `#rrggbb`. */
const contrast = (a: string, b: string) => {
    const light = (colour: string) => {
        const [red, green, blue] = [1, 3, 5].map(at => parseInt(colour.slice(at, at + 2), 16) / 255).map(part => part <= .04045 ? part / 12.92 : ((part + .055) / 1.055) ** 2.4);
        return .2126 * red + .7152 * green + .0722 * blue;
    };
    const [more, less] = [light(a), light(b)].sort((x, y) => y - x);
    return (more + .05) / (less + .05);
};
const styleOf = (element: Locator, name: string) => element.evaluate((e, name) => getComputedStyle(e).getPropertyValue(name), name);

const NAMES = {ar: "عيادة النور", en: "El Nour Clinic"};
const AFTER = {ar: "قائمة اليوم", en: "Today's list"};
/** An example of a bar with the mark in it. */
const markOf = (page: Page, lang: Lang = "ar") => ({
    letter: page.getByText(lang === "ar" ? "ن" : "N", {exact: true}),
    name: page.getByText(NAMES[lang], {exact: true}),
    after: page.getByText(AFTER[lang], {exact: true}),
    picture: page.locator("[data-clinic-ui] img"),
});
/** A logo that is on the screen: its plate, and the picture as it is drawn in its box. */
const logoOf = async (page: Page) => {
    const {picture} = markOf(page);
    await expect(picture).toBeVisible();
    return picture.evaluate((image: HTMLImageElement) => {
        const [box, plate, style] = [image.getBoundingClientRect(), image.parentElement!, getComputedStyle(image)];
        const {left, right, top, bottom, width, height} = plate.getBoundingClientRect();
        const ratio = image.naturalWidth / image.naturalHeight;
        const isWhole = style.objectFit === "contain" || Math.abs(box.width / box.height - ratio) < .02;
        const drawnHeight = Math.min(box.height, box.width / ratio);
        const edges = parseFloat(getComputedStyle(plate).borderTopWidth) * 2;
        return {
            ratio, isWhole, drawnHeight, drawnWidth: drawnHeight * ratio, width, height, room: height - edges,
            isInside: box.left >= left - .5 && box.right <= right + .5 && box.top >= top - .5 && box.bottom <= bottom + .5,
            ground: getComputedStyle(plate).backgroundColor,
        };
    });
};

test.describe("Parts: the clinic's mark @area:ux", () => {
    onlyOnce();

    test("the letter is black or white, the clearer one, on exactly the clinic's colour, and its square has an edge that is seen, day and night @LOOK-077 @smoke", async ({page}) => {
        for (const colour of ["ffffff", "000000", "ffd600", "c8102e"]) {
            await openExample(page, "look", "Letter", {colour});
            const {letter, name} = markOf(page);
            for (const colorScheme of ["light", "dark"] as const) {
                await page.emulateMedia({colorScheme});
                await settle(page);
                const where = `#${colour}, ${colorScheme}`;
                expect(hex(await styleOf(letter, "background-color")), where).toBe(`#${colour}`);
                const clearer = contrast("#ffffff", `#${colour}`) >= contrast("#000000", `#${colour}`) ? "#ffffff" : "#000000";
                expect(hex(await styleOf(letter, "color")), where).toBe(clearer);
                const bar = hex(await letter.evaluate(element => {
                    let ground = element.parentElement!;
                    while (getComputedStyle(ground).backgroundColor === "rgba(0, 0, 0, 0)") ground = ground.parentElement!;
                    return getComputedStyle(ground).backgroundColor;
                }));
                expect(parseFloat(await styleOf(letter, "border-top-width")), where).toBeGreaterThanOrEqual(1);
                expect(contrast(hex(await styleOf(letter, "border-top-color")), bar), `${where}: the edge on the bar`).toBeGreaterThanOrEqual(3);
                await expectOnTop(name, `${where}: the name`);
            }
        }
    });

    test("a black logo stands on white day and night, a white one on the dark plate, both whole @LOOK-072 @smoke", async ({page}) => {
        for (const [example, ground] of [["Black logo", fixed.both["logo-plate"]], ["White logo", fixed.both["logo-plate-dark"]]]) {
            for (const colorScheme of ["light", "dark"] as const) {
                await page.emulateMedia({colorScheme});
                await openExample(page, "look", example);
                const logo = await logoOf(page);
                expect(hex(logo.ground), `${example}, ${colorScheme}`).toBe(ground);
                expect(logo, `${example}, ${colorScheme}`).toMatchObject({isWhole: true, isInside: true});
            }
        }
    });

    for (const [size, heights] of [["computer", 3], ["tablet", 3], ["phone", 2]] as const)
        test(`on the ${size} a logo is at most ${heights} heights wide, whole and in proportion; one twice as wide as high has the full height @LOOK-073 @smoke`, async ({page}) => {
            await page.setViewportSize(SIZES[size]);
            const height = parseFloat(fixed.both.letter);
            for (const [example, ratio] of [["Black logo", 1], ["Logo twice as wide", 2], ["Logo five times as wide", 5]] as const) {
                await openExample(page, "look", example);
                const logo = await logoOf(page);
                const where = `${size}, ${example}`;
                expect(logo.ratio, where).toBeCloseTo(ratio, 1);
                expect(logo, where).toMatchObject({isWhole: true, isInside: true});
                expectNear(logo.height, height, `${where}: the plate's height`);
                expect(logo.width, `${where}: the plate's width`).toBeLessThanOrEqual(heights * height + .5);
                if (ratio === 5) expect(logo.drawnWidth, `${where}: it uses the room it has`).toBeGreaterThan(heights * height * .8);
                else expectNear(logo.drawnHeight, logo.room, `${where}: the full height`);
            }
        });

    test("with its logo on its way, there, failed or no picture, the name and what follows it stay; without its picture the letter stands beside the name @LOOK-074 @smoke", async ({page}) => {
        for (const [size, room] of [["computer", 96], ["phone", 64]] as const) {
            await page.setViewportSize(SIZES[size]);
            for (const lang of ["ar", "en"] as const) {
                const {letter, name, after, picture} = markOf(page, lang);
                const placesOf = async () => [await rectOf(name), await rectOf(after)];
                await openExample(page, "look", "Letter", {lang});
                const [alone, square] = [await rectOf(name), await rectOf(letter)];
                await openExample(page, "look", "Black logo", {lang});
                await expect(picture).toBeVisible();
                const there = await placesOf();
                expectNear(Math.abs(there[0].left - alone.left), room - square.width, `${size}, ${lang}: the logo's place`);

                await openExample(page, "look", "Logo on its way", {lang});
                await expect(name).toBeVisible();
                await expect(letter).toHaveCount(0);
                await expect(picture).toHaveCount(0);
                expect(await placesOf(), `${size}, ${lang}: on its way`).toEqual(there);

                for (const example of ["Logo that failed", "Logo that is no picture"]) {
                    await openExample(page, "look", example, {lang});
                    await expect(letter, example).toBeVisible();
                    await expect(picture, example).toHaveCount(0);
                    expect(await placesOf(), `${size}, ${lang}: ${example}`).toEqual(there);
                    const [mark, words] = [await rectOf(letter), await rectOf(name)];
                    const [apart, apartAlone] = lang === "ar" ? [mark.left - words.right, square.left - alone.right] : [words.left - mark.right, alone.left - square.right];
                    expectNear(apart, apartAlone, `${size}, ${lang}, ${example}: the letter is beside the name`);
                }
            }
        }
    });

    test("a clinic's name of 40 letters is whole beside its letter and beside its logo, on the computer and the phone @LOOK-078 @smoke", async ({page}) => {
        const name = "مركز النور التخصصي لطب الأطفال والعائلات";
        const logo = "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="160" height="80"><path d="M0 0h160v80H0z"/></svg>`);
        for (const size of ["computer", "phone"] as const) {
            await page.setViewportSize(SIZES[size]);
            await openScene(page, "Page");
            await tell(page, {clinic: name});
            const bar = page.getByRole("banner");
            const words = bar.getByText(name, {exact: true});
            const expectWhole = async (what: string, mark: Locator) => {
                await expect(mark, what).toBeVisible();
                await settle(page);
                await expectOnTop(words, what);
                const {isCut, isInBar} = await words.evaluate(element => {
                    const range = document.createRange();
                    range.selectNodeContents(element);
                    const text = range.getBoundingClientRect();
                    const [box, around] = [element.closest("header,[role=banner]")!.getBoundingClientRect(), element.parentElement!];
                    return {isCut: around.scrollWidth > around.clientWidth + 1 || getComputedStyle(element).textOverflow === "ellipsis", isInBar: text.top >= box.top - 1 && text.bottom <= box.bottom + 1};
                });
                expect({isCut, isInBar}, what).toEqual({isCut: false, isInBar: true});
            };
            await expectWhole(`${size}, the letter`, bar.getByText("ن", {exact: true}));
            await tell(page, {logo});
            await expectWhole(`${size}, the logo`, bar.locator("img"));
        }
    });
});

test.describe("Parts: the preview of a look @area:ux", () => {
    onlyOnce();
    const preview = (page: Page) => page.getByRole("region", {name: "معاينة الشكل", exact: true});

    /** What the picture holds, with the colours of what means something and the places from the picture's corner. */
    const measure = (page: Page) => preview(page).evaluate(region => {
        const root = region.querySelector<HTMLElement>("[data-clinic-ui]")!;
        const from = root.getBoundingClientRect();
        const placeOf = (element: Element) => {
            const {left, top, width, height} = element.getBoundingClientRect();
            return [left - from.left, top - from.top, width, height].map(value => Math.round(value * 2) / 2);
        };
        const lines = [...root.querySelectorAll("li")];
        const coloursOf = (element: Element) => {
            const {color, backgroundColor, borderTopColor} = getComputedStyle(element);
            return [color, backgroundColor, borderTopColor].join(" ");
        };
        return {
            lines: lines.map(line => line.textContent),
            meaning: lines.map(line => {
                // The word at the line's end, with its mark
                const mark = [...line.querySelectorAll("span")].find(element => !/^(transparent|rgba\(0, 0, 0, 0\))$/.test(getComputedStyle(element).backgroundColor))!;
                return `${mark.textContent}: ${coloursOf(mark)}`;
            }),
            danger: coloursOf([...root.querySelectorAll("button")].at(-1)!),
            main: getComputedStyle(root.querySelector("button")!).backgroundColor,
            controls: [...root.querySelectorAll("li, button")].map(element => ({words: element.textContent, place: placeOf(element)})),
        };
    });

    test("whatever the clinic's colour, an alert, a call, paid and owed look the same and every button has its place; another theme only changes widths @LOOK-054 @LOOK-084 @smoke", async ({page}) => {
        await openExample(page, "look", "Preview");
        const ours = await measure(page);
        expect(ours.lines).toHaveLength(4);
        for (const colour of ["07495D", "C8102E", "FFE98A"]) {
            await openExample(page, "look", "Preview", {colour});
            const own = await measure(page);
            if (colour !== "07495D") expect(own.main, `${colour}: the main button`).not.toBe(ours.main);
            expect({...own, main: ""}, colour).toEqual({...ours, main: ""});
        }
        await openExample(page, "look", "Preview", {look: "nabd"});
        const nabd = await measure(page);
        expect(nabd.meaning).toEqual(ours.meaning);
        expect(nabd.danger).toBe(ours.danger);
        const orderAndHeights = ({controls}: typeof ours) => controls.map(({words, place}) => `${words}: ${Math.round(place[3])} px`);
        expect(orderAndHeights(nabd)).toEqual(orderAndHeights(ours));
    });

    test("it turns to night and to the phone, whatever the device is; the page round it stays, and the logo has its real size @LOOK-081 @LOOK-082 @smoke", async ({page}) => {
        await page.setViewportSize(SIZES.computer);
        await openExample(page, "look", "Preview with a logo", {colour: "1565C0"});
        const region = preview(page);
        const picture = region.locator("[data-clinic-ui]");
        const logo = await logoOf(page);
        expectNear(logo.height, parseFloat(fixed.both.letter), "the logo's height");
        const ground = () => styleOf(picture, "background-color");
        const [day, wide] = [await ground(), (await rectOf(picture)).width];
        const around = () => page.evaluate(() => {
            const root = document.querySelector<HTMLElement>("[data-clinic-ui]")!;
            return [root.dataset.clinicUi, root.dir, getComputedStyle(root).backgroundColor, getComputedStyle(root).color, document.documentElement.dir];
        });
        const before = await around();
        const choices = await rectOf(region.getByRole("radio", {name: "ليلًا", exact: true}));

        await region.getByRole("radio", {name: "ليلًا", exact: true}).click();
        await settle(page);
        const night = await ground();
        expect(contrast(hex(night), "#000000"), "dark").toBeLessThan(contrast(hex(day), "#000000"));
        await region.getByRole("radio", {name: "موبايل", exact: true}).click();
        await settle(page);
        expect((await rectOf(picture)).width, "narrower").toBeLessThan(wide);
        expect((await rectOf(picture)).width, "as a phone").toBeLessThanOrEqual(430);
        await region.getByRole("radio", {name: "English", exact: true}).click();
        await expect(picture).toHaveAttribute("dir", "ltr");
        await expect(picture.getByText("Mark as arrived", {exact: true})).toBeVisible();
        await expect(region.getByRole("radio", {name: "ليلًا", exact: true}), "the choices stay in the page's language").toBeVisible();
        expect(await around()).toEqual(before);
        expect(await rectOf(region.getByRole("radio", {name: "ليلًا", exact: true}))).toEqual(choices);

        await page.emulateMedia({colorScheme: "dark"});
        expect(await ground(), "the device's night changes nothing in it").toBe(night);
        await region.getByRole("radio", {name: "نهارًا", exact: true}).click();
        await settle(page);
        expect(await ground(), "its day is its own").toBe(day);
    });
});
