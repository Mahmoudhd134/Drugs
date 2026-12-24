import {describe, expect, test} from "vitest";
import {fireEvent, screen, within} from "@testing-library/react";
import {lookOf, valueIn} from "../../../test/pages/clinicLook.ts";
import {expectIcon, expectInOrder, plain, said, show} from "../../../test/testUi.tsx";
import {LookPreview} from "./LookPreview.tsx";

// A look before it is chosen: docs/features/foundation/tech.md "The look" (`LookPreview`), docs/design/ui-parts.md "The preview
// of a look". Day and night, sizes and places on the screen: e2e/ui-parts/clinic-look.spec.ts.

const TEXTS = {
    ar: {
        name: "معاينة الشكل", night: "ليلًا", phone: "موبايل", other: "English", main: "سجّل الوصول", danger: "ألغِ الحجز",
        list: [["سلمى فاروق", "حساسية: بنسلين"], ["يوسف حمدي", "مطلوب الآن"], ["هدى كامل", "دفعت 300 ج"], ["طارق عادل", "عليه 150 ج"]],
    },
    en: {
        name: "Preview of the look", night: "Night", phone: "Phone", other: "العربية", main: "Mark as arrived", danger: "Cancel the booking",
        list: [["Salma Farouk", "Allergy: penicillin"], ["Youssef Hamdy", "Called now"], ["Hoda Kamel", "Paid EGP 300"], ["Tarek Adel", "Owes EGP 150"]],
    },
};
/** The sentences of the theme (src/ui/theme/README.md), in the order the case gives the colours. */
const SENTENCES = [
    ["#07495D", "الأزرار بهذا اللون نهارًا، وبدرجة أفتح منه ليلًا.", "Buttons use this colour by day and a lighter shade of it at night."],
    ["#00E3FF", "الأزرار بدرجة معدّلة من هذا اللون لتظهر ويُقرأ الكلام عليها.", "Buttons use an adjusted shade of this colour so they stand out and their text can be read."],
    ["#C8102E", "هذا اللون قريب من لون «الحساسية والخطر»، فأخذت الأزرار درجة منه أبعد حتى لا يختلطا.", "This colour is close to “Allergy and danger”, so buttons use a shade of it further away and the two aren't confused."],
    ["#808080", "هذا اللون بلا درجة واضحة، فالأزرار بلون محايد لتظهر جيدًا.", "This colour has no clear hue, so buttons are neutral and stand out."],
    ["#001F3F", "الأزرار بدرجة معدّلة من هذا اللون لتظهر ويُقرأ الكلام عليها.", "Buttons use an adjusted shade of this colour so they stand out and their text can be read."],
];
const CLINIC = {name: "عيادة النور"};
const preview = (color: string | null, logo?: { url: string }) => <LookPreview look={{theme: "nasim", color}} clinic={{...CLINIC, logo}}/>;

describe.each(["ar", "en"] as const)("the preview of a look (%s) @area:ux", lang => {
    const t = TEXTS[lang];
    const region = () => screen.getByRole("region", {name: t.name});
    /** The picture's own root, inside the page's. */
    const picture = () => region().querySelector<HTMLElement>("[data-clinic-ui]")!;

    test("a day list with an alert, a call, a paid and an owed one, each with its word, and the main button beside the dangerous one @LOOK-081", async () => {
        await show(preview("#1565C0", {url: "data:image/png;base64,AAAA"}), {lang});
        const inside = within(picture());
        const lines = inside.getAllByRole("listitem");
        expect(lines).toHaveLength(4);
        t.list.forEach(([name, word], index) => {
            expect(within(lines[index]).getByText(said(name))).toBeInTheDocument();
            expect(plain(lines[index].textContent)).toContain(word);
        });
        expectIcon(lines[0]);
        const [logo, name, main, danger] = [picture().querySelector("img")!, inside.getByText(said(CLINIC.name)), inside.getByText(said(t.main)), inside.getByText(said(t.danger))];
        expectInOrder(logo, name, lines[0], main, danger);
        expect(main.closest("button")!.parentElement).toBe(danger.closest("button")!.parentElement);
    });

    test("a clinic without a logo has its letter there, and nothing in the picture can be pressed @LOOK-081", async () => {
        await show(preview(null), {lang});
        expect(within(picture()).getByText("ن", {exact: true})).toBeInTheDocument();
        expect(picture().closest("[inert]")).not.toBeNull();
        expect(region().closest("[inert]"), "its choices can").toBeNull();
    });

    test("a colour close to danger: the letter's square has exactly it, the main button another, and the sentence names what it is close to @LOOK-055", async () => {
        await show(preview("#C8102E"), {lang});
        expect(lookOf(picture()).colour).toBe("#c8102e");
        expect(valueIn(picture(), "main")).toMatch(/^#[0-9a-f]{6}$/);
        expect(valueIn(picture(), "main")).not.toBe("#c8102e");
        expect(region()).toHaveTextContent(lang === "ar" ? "«الحساسية والخطر»" : "“Allergy and danger”");
    });

    test("the sentence follows the colour, read out politely @LOOK-083", async () => {
        const {again} = await show(preview(null), {lang});
        for (const [colour, ar, en] of SENTENCES) {
            again(preview(colour));
            const sentence = screen.getByText(lang === "ar" ? ar : en);
            expect(sentence, colour).toBeInTheDocument();
            expect(sentence.closest("[aria-live=polite]"), colour).not.toBeNull();
            for (const [, otherAr, otherEn] of SENTENCES) {
                const other = lang === "ar" ? otherAr : otherEn;
                if (other !== sentence.textContent) expect(region()).not.toHaveTextContent(other);
            }
        }
    });

    test("it turns to night, the phone and the other language by itself; the page round it stays @LOOK-082", async () => {
        const {user} = await show(preview("#1565C0"), {lang});
        const page = document.querySelector<HTMLElement>("[data-clinic-ui]")!;
        const around = () => [page.dataset.clinicUi, page.lang, page.dir, document.documentElement.lang, document.documentElement.dir, localStorage.getItem("language")];
        const before = around();
        const [day, computer] = [valueIn(picture(), "ground"), valueIn(picture(), "bar-height")];
        for (const choice of [t.night, t.phone, t.other]) await user.click(within(region()).getByRole("radio", {name: said(choice)}));

        const other = lang === "ar" ? "en" : "ar";
        expect(valueIn(picture(), "ground")).not.toBe(day);
        expect([computer, valueIn(picture(), "bar-height")]).toEqual(["60px", "56px"]);
        expect([picture().lang, picture().dir]).toEqual([other, other === "ar" ? "rtl" : "ltr"]);
        expect(within(picture()).getByText(said(TEXTS[other].main))).toBeInTheDocument();
        expect(screen.getByRole("region", {name: t.name}), "the choices stay in the page's language").toBeInTheDocument();
        expect(around()).toEqual(before);
    });

    test("a picture that can't be shown leaves the letter @LOOK-074", async () => {
        await show(preview(null, {url: "data:image/png;base64,AAAA"}), {lang});
        fireEvent.error(picture().querySelector("img")!);
        expect(picture().querySelector("img")).toBeNull();
        expect(within(picture()).getByText("ن", {exact: true})).toBeInTheDocument();
    });
});
