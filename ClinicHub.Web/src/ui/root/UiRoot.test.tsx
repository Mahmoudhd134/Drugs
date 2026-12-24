import {act, screen, waitFor} from "@testing-library/react";
import type {UserEvent} from "@testing-library/user-event";
import {Pencil, Users} from "lucide-react";
import type {ReactNode} from "react";
import {afterEach, beforeEach, describe, expect, test, vi} from "vitest";
import i18n from "../../i18n";
import {setViewportWidth} from "../../test/viewport.ts";
import {Button} from "../button/Button.tsx";
import {IconButton} from "../button/IconButton.tsx";
import {DoctorCall} from "../call/DoctorCall.tsx";
import {DateField} from "../field/DateField.tsx";
import {MoneyField} from "../field/MoneyField.tsx";
import {SearchField} from "../field/SearchField.tsx";
import {SelectField} from "../field/SelectField.tsx";
import {TextField} from "../field/TextField.tsx";
import {Bell} from "../frame/Bell.tsx";
import {Frame} from "../frame/Frame.tsx";
import {PageTop} from "../frame/PageTop.tsx";
import {Menu} from "../menu/Menu.tsx";
import {Panel} from "../panel/Panel.tsx";
import {Loading} from "../placeholder/Loading.tsx";
import {ResultMessage} from "../result/ResultMessage.tsx";
import {OfflineStrip} from "../strip/OfflineStrip.tsx";
import {Strips} from "../strip/Strips.tsx";
import {aDay, said, show, stopClock, tooltip} from "../../test/testUi.tsx";
import {Window} from "../window/Window.tsx";

const nothing = () => undefined;
const act1 = {label: "احفظ السعر", onPress: nothing};

type Drawn = [what: string, part: ReactNode, open: (user: UserEvent) => Promise<unknown>, find: () => Promise<HTMLElement>];
const DRAWN_ELSEWHERE: Drawn[] = [
    ["a window", <Window open onClose={nothing} title="تغيير السعر" act={act1}>يبقى ما سُجّل.</Window>, async () => undefined, () => screen.findByRole("dialog")],
    ["a menu", <Menu items={[{id: "edit", label: "غيّر الموعد", onPress: nothing}]}/>, user => user.click(screen.getByRole("button")), () => screen.findByRole("menu")],
    [
        "a list", <SelectField label="المدة" options={[{value: 1, label: "يوم"}]} value={null} onChange={nothing}/>,
        user => user.click(screen.getByRole("combobox")), () => screen.findByRole("listbox"),
    ],
    [
        "the results of a search",
        <SearchField label="ابحث" text="علي" onTextChange={nothing} results={["علي حسن"]} keyOf={String} nameOf={String} show={String} onChoose={nothing}/>,
        user => user.type(screen.getByRole("combobox"), "ي"), () => screen.findByRole("listbox"),
    ],
    ["a calendar", <DateField label="الموعد" today={aDay("2026-12-22")} value={null} onChange={nothing}/>, async () => undefined, () => screen.findByRole("grid")],
    [
        "a tooltip", <IconButton icon={Pencil} name="غيّر السعر" onPress={nothing}/>, user => user.hover(screen.getByRole("button")),
        () => waitFor(() => {
            expect(tooltip("غيّر السعر")).toBeDefined();
            return tooltip("غيّر السعر")!;
        }),
    ],
];

describe("what a part draws elsewhere in the page @area:ux", () => {
    test.each(DRAWN_ELSEWHERE)("%s has the root's look, language and direction @PART-010", async (_what, part, open, find) => {
        const {user, container} = await show(part, {look: "nabd"});
        await open(user);
        const drawn = await find();
        expect(drawn.closest("[data-clinic-ui]")).toBe(container.querySelector("[data-clinic-ui]"));
        expect(drawn.closest("[data-clinic-ui]")).toHaveAttribute("data-clinic-ui", "nabd");
        expect(drawn.closest("[lang]")).toHaveAttribute("lang", "ar");
        expect(drawn.closest("[dir]")).toHaveAttribute("dir", "rtl");
    });

    test.each(DRAWN_ELSEWHERE)("%s, in English @PART-010", async (_what, part, open, find) => {
        const {user} = await show(part, {lang: "en"});
        await open(user);
        const drawn = await find();
        expect(drawn.closest("[data-clinic-ui]")).toHaveAttribute("data-clinic-ui", "nasim");
        expect(drawn.closest("[lang]")).toHaveAttribute("lang", "en");
        expect(drawn.closest("[dir]")).toHaveAttribute("dir", "ltr");
    });
});

const speak = (lang: "ar" | "en") => act(async () => {
    await i18n.changeLanguage(lang);
});

describe("the parts' own words @area:ux", () => {
    test("they change with the language, on what is already open @PART-014", async () => {
        await show(<ResultMessage result={{id: 1, kind: "done", text: "‹1›", act: {onPress: nothing}}} onClose={nothing}/>);
        const expectNames = (...names: string[]) => {
            for (const name of names) expect(screen.getByRole("button", {name})).toBeInTheDocument();
        };
        expectNames("تراجع", "إغلاق");
        await speak("en");
        expectNames("Undo", "Close");
        expect(screen.queryByRole("button", {name: "تراجع"})).not.toBeInTheDocument();
        await speak("ar");
        expectNames("تراجع", "إغلاق");
    });

    test("a window's words change with the language @PART-014", async () => {
        await show(<Window open onClose={nothing} forGood title="‹1›" act={act1}>‹2›</Window>);
        expect(await screen.findByRole("button", {name: "ليس الآن"})).toBeInTheDocument();
        expect(screen.getByText("لا يمكن الرجوع.")).toBeInTheDocument();
        await speak("en");
        expect(screen.getByRole("button", {name: "Not now"})).toBeInTheDocument();
        expect(screen.getByRole("button", {name: "Close"})).toBeInTheDocument();
        expect(screen.getByText("This can't be undone.")).toBeInTheDocument();
    });

    test.each([["ar", "رجوع"], ["en", "Back"]] as const)("%s: on the phone a panel has a back button @PART-014", async (lang, back) => {
        setViewportWidth(390);
        const onClose = vi.fn();
        const {user} = await show(<Panel open subject="1" onClose={onClose} title="‹1›">‹2›</Panel>, {lang});
        await user.click(await screen.findByRole("button", {name: back}));
        expect(onClose).toHaveBeenCalledTimes(1);
    });
});

// Every text of the parts is put between ‹ and ›, and so is every text the page gives: a word outside them is a part's own
const marked = (texts: unknown): unknown => typeof texts === "string" ? `‹${texts}›`
    : Object.fromEntries(Object.entries(texts as object).map(([key, value]) => [key, marked(value)]));
const wordsOutside = (text: string) => {
    let rest = text;
    while (/‹[^‹›]*›/.test(rest)) rest = rest.replace(/‹[^‹›]*›/g, " ");
    return rest.match(/\p{L}+/gu) ?? [];
};
const everyText = () => [
    ...[...document.body.querySelectorAll("*")].flatMap(element => [
        ...["aria-label", "aria-roledescription", "aria-valuetext", "title", "alt", "placeholder"].map(name => element.getAttribute(name) ?? ""),
        ...(element.matches("style, script") ? [] : [...element.childNodes].filter(node => node.nodeType === Node.TEXT_NODE).map(node => node.textContent ?? "")),
    ]),
].filter(Boolean);

const anAct = {label: "‹أدخل علي›", onPress: nothing};
const DESTINATIONS = ["1", "2", "3", "4", "5"].map(id => ({id, label: `‹${id}›`, icon: Users, href: `/${id}`}));
const PARTS: [part: string, drawn: ReactNode, its: string, open?: string][] = [
    ["a disabled Button", <Button onPress={nothing} disabledReason="‹سبب›">‹احفظ›</Button>, "‹سبب›"],
    ["TextField", <TextField label="‹الاسم›" optional value="" onChange={nothing}/>, "‹(اختياري)›"],
    ["MoneyField", <MoneyField label="‹السعر›" value={300} onChange={nothing}/>, "‹ج›"],
    ["SelectField", <SelectField label="‹المدة›" options={[{value: 1, label: "‹يوم›"}]} value={null} onChange={nothing}/>, "‹اختر›", "combobox"],
    ["SearchField", <SearchField label="‹ابحث›" text="" onTextChange={nothing} results={undefined} keyOf={String} nameOf={String} show={String} onChoose={nothing}/>, "‹ابحث›", "combobox"],
    ["Menu", <Menu of="‹علي حسن›" items={[{id: "stop", label: "‹أوقف›", danger: true, opensWindow: true, onPress: nothing}]}/>, "‹خيارات أكثر", "button"],
    ["Window", <Window open onClose={nothing} forGood title="‹إيقاف›" act={{...anAct, danger: true}}>‹ما يبقى›</Window>, "‹ليس الآن›"],
    ["Panel", <Panel open subject="1" onClose={nothing} title="‹علي حسن›" returnTo={anAct}>‹الموعد›</Panel>, "‹إغلاق›"],
    ["Strips", <Strips items={[{id: "1", text: "‹1›"}, {id: "2", text: "‹2›"}]} most={1} rest={count => `‹${count} آخرون›`} onOpenRest={nothing}/>, "‹1 آخرون›"],
    ["OfflineStrip", <OfflineStrip>‹لا يوجد إنترنت›</OfflineStrip>, "‹لا يوجد إنترنت›"],
    ["ResultMessage", <ResultMessage result={{id: 1, kind: "unknown", text: "‹لا نعرف›", act: {onPress: nothing}}} onClose={nothing}/>, "‹تأكد الآن›"],
    ["DoctorCall", <DoctorCall call={{id: 1, number: 5, name: "‹علي حسن›", doctor: "‹د. هدى›"}} more={1} act={anAct} onNoReply={nothing}/>, "‹مطلوب الآن›"],
    ["Bell", <Bell count={3} onPress={nothing}/>, "‹التنبيهات: 3 تنتظر ردًا›"],
    ["PageTop", <PageTop title="‹المرضى›" facts="‹7 ينتظرون›"/>, "‹المرضى›"],
    [
        "Frame",
        <Frame clinic={{name: "‹عيادة النور›", letter: "‹ن›"}} destinations={DESTINATIONS} onNavigate={nothing} person="‹سارة›" onLock={nothing} onReport={nothing} bell={{count: 1, onPress: nothing}}>
            ‹الصفحة›
        </Frame>,
        "‹اذهب إلى المحتوى›",
    ],
];

describe("words a part writes @area:ux", () => {
    const original = structuredClone(i18n.getResourceBundle("ar", "translation").ui) as object;
    beforeEach(() => void i18n.addResourceBundle("ar", "translation", {ui: marked(original)}, true, true));
    afterEach(() => void i18n.addResourceBundle("ar", "translation", {ui: original}, true, true));

    test.each(PARTS)("%s: none outside the ui texts and the page's own @PART-014", async (_part, drawn, its, open) => {
        const {user} = await show(drawn);
        if (open) await user.click(await screen.findByRole(open));
        await waitFor(() => expect(everyText().join("\n").replace(/[\u2066-\u2069]/g, "")).toContain(its));
        expect(everyText().flatMap(wordsOutside)).toEqual([]);
    });

    test("a slow Button and a slow Loading: none either @PART-014", async () => {
        const clock = stopClock();
        const {user} = await show(<><Button onPress={() => new Promise<void>(nothing)}>‹احفظ›</Button><Loading><i/></Loading></>);
        await user.click(screen.getByRole("button", {name: said("‹احفظ›")}));
        await clock.pass(3_000);
        expect(everyText().join("\n")).toContain("‹ما زلنا نحاول. لا تضغط مرة أخرى.›");
        expect(everyText().join("\n")).toContain("‹جارٍ التحميل›");
        expect(everyText().flatMap(wordsOutside)).toEqual([]);
    });
});
