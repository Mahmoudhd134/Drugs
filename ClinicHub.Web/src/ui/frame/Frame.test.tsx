import {act, fireEvent, screen, waitFor, within} from "@testing-library/react";
import {Users} from "lucide-react";
import {useState} from "react";
import {afterEach, describe, expect, test, vi} from "vitest";
import {setViewportWidth} from "../../test/viewport.ts";
import {Panel} from "../panel/Panel.tsx";
import {expectIcon, expectInOrder, listen, plain, show} from "../../test/testUi.tsx";
import {ReturnStrip} from "../strip/ReturnStrip.tsx";
import {BackButton} from "./BackButton.tsx";
import {BarSearch} from "./BarSearch.tsx";
import {Bell} from "./Bell.tsx";
import {Frame} from "./Frame.tsx";
import {MainButton} from "./MainButton.tsx";
import {PageTop} from "./PageTop.tsx";

const nothing = () => undefined;
const DESTINATIONS = ["قائمة اليوم", "المرضى", "الحسابات", "الموظفون", "العيادة", "التقارير"]
    .map((label, i) => ({id: `page${i}`, label, icon: Users, href: `/page${i}`}));

/**
 * The bar's destinations and the phone's. Both may be in the page, one hidden by css, which jsdom doesn't know: then the
 * first is the computer's and the last the phone's; which of them shows is for the browser tests.
 */
const menus = () => screen.getAllByRole("navigation", {name: "القائمة الرئيسية"});
const computerMenu = () => menus()[0];
const phoneMenu = () => menus()[menus().length - 1];

const showFrame = async (count = 3) => {
    const onNavigate = vi.fn();
    const shown = await show(
        <Frame clinic={{name: "عيادة النور", letter: "ن"}} destinations={DESTINATIONS.slice(0, count)} current="page1" onNavigate={onNavigate} person="سارة"
               onLock={nothing} onReport={nothing} bell={{count: 3, onPress: nothing}} offline="لا يوجد إنترنت.">
            <PageTop title="المرضى"/>
            <Panel open subject="1" onClose={nothing} title="علي حسن">موعده 5:30 م</Panel>
        </Frame>);
    return {...shown, onNavigate};
};

/** Whether the browser was left to follow the link; it goes nowhere here. */
const followed = () => {
    const seen: boolean[] = [];
    const look = (event: Event) => {
        seen.push(!event.defaultPrevented);
        event.preventDefault();
    };
    window.addEventListener("click", look);
    stopLooking = () => window.removeEventListener("click", look);
    return seen;
};
let stopLooking = nothing as () => void;
afterEach(() => stopLooking());

describe("Bell @area:ux", () => {
    test.each([
        ["ar", 0, "التنبيهات: لا شيء ينتظر ردًا"], ["ar", 1, "التنبيهات: واحد ينتظر ردًا"], ["ar", 2, "التنبيهات: اثنان ينتظران ردًا"],
        ["ar", 3, "التنبيهات: 3 تنتظر ردًا"], ["ar", 10, "التنبيهات: 10 تنتظر ردًا"], ["ar", 11, "التنبيهات: 11 تنتظر ردًا"],
        ["ar", 99, "التنبيهات: 99 تنتظر ردًا"], ["ar", 100, "التنبيهات: 100 تنتظر ردًا"],
        ["en", 0, "Notifications: nothing waiting for a reply"], ["en", 1, "Notifications: 1 waiting for a reply"], ["en", 2, "Notifications: 2 waiting for a reply"],
        ["en", 3, "Notifications: 3 waiting for a reply"], ["en", 10, "Notifications: 10 waiting for a reply"], ["en", 11, "Notifications: 11 waiting for a reply"],
        ["en", 99, "Notifications: 99 waiting for a reply"], ["en", 100, "Notifications: 100 waiting for a reply"],
    ] as const)("%s, %d waiting: «%s» @PART-071", async (lang, count, name) => {
        await show(<Bell count={count} onPress={nothing}/>, {lang});
        expect(screen.getByRole("button", {name})).toBeInTheDocument();
    });

    test.each([[0, null], [1, "1"], [12, "12"], [99, "99"], [100, "99+"]])("%d waiting: the badge says %s @PART-072", async (count, badge) => {
        const onPress = vi.fn();
        const {user} = await show(<Bell count={count} onPress={onPress}/>);
        const bell = screen.getByRole("button", {name: /^التنبيهات/});
        expect(within(bell).queryAllByText(/^\d+\+?$/).map(element => element.textContent)).toEqual(badge ? [badge] : []);
        await user.click(bell);
        expect(onPress).toHaveBeenCalledTimes(1);
    });
});

describe("Frame @area:ux", () => {
    const place = {
        skip: () => screen.getByRole("link", {name: "اذهب إلى المحتوى"}), bar: () => screen.getByRole("banner"), page: () => screen.getByRole("main"),
        panel: () => screen.getByRole("complementary", {name: "علي حسن"}),
    };

    test("the computer: skip link, bar, destinations, page, panel @PART-160", async () => {
        setViewportWidth(1366);
        const {user} = await showFrame();
        expectInOrder(place.skip(), place.bar(), computerMenu(), place.page(), place.panel());
        expect(within(place.page()).getByRole("heading", {level: 1, name: "المرضى"})).toBeInTheDocument();
        expect(place.bar()).toHaveTextContent("عيادة النور");
        (document.activeElement as HTMLElement).blur();
        await user.tab();
        expect(place.skip()).toHaveFocus();
    });

    test("the phone: skip link, bar, page, bottom bar @PART-160", async () => {
        setViewportWidth(390);
        await show(
            <Frame clinic={{name: "عيادة النور", letter: "ن"}} destinations={DESTINATIONS.slice(0, 3)} onNavigate={nothing} person="سارة" onLock={nothing} onReport={nothing}>
                <PageTop title="المرضى"/>
            </Frame>);
        expectInOrder(place.skip(), place.bar(), place.page(), phoneMenu());
    });

    test.each([
        ["ar", "مشكلة أو طلب", "اقفل أو بدّل", "المزيد"], ["en", "Problem or request", "Lock or switch user", "More"],
    ] as const)("%s: the frame's own words: «%s», «%s», «%s» @PART-209", async (lang, report, lock, more) => {
        setViewportWidth(1366);
        await show(
            <Frame clinic={{name: "عيادة النور", letter: "ن"}} destinations={DESTINATIONS.slice(0, 3)} onNavigate={nothing} person="سارة" onLock={nothing} onReport={nothing}>
                <PageTop title="المرضى"/>
            </Frame>, {lang});
        for (const name of [report, lock, more]) expect(screen.getAllByRole("button", {name}).length, name).toBeGreaterThan(0);
    });

    test("the bar's empty search says what can be searched for, and has it as its name too @PART-210", async () => {
        setViewportWidth(1366);
        const label = "الاسم أو الموبايل أو رقم الملف";
        await show(
            <Frame clinic={{name: "عيادة النور", letter: "ن"}} destinations={DESTINATIONS.slice(0, 3)} onNavigate={nothing} person="سارة"
                   search={<BarSearch label={label} text="" onTextChange={nothing} results={[]} keyOf={String} nameOf={String} show={String} onChoose={nothing}/>}>
                <PageTop title="المرضى"/>
            </Frame>);
        const search = screen.getByRole("combobox", {name: label, hidden: true});
        expect(search).toHaveAttribute("placeholder", label);
        expect((search as HTMLInputElement).labels?.[0]).toHaveTextContent(label);
    });

    test("destinations are links, the open one is the current page @PART-160", async () => {
        await showFrame();
        const links = within(computerMenu()).getAllByRole("link");
        expect(links.map(link => plain(link.textContent))).toEqual(["قائمة اليوم", "المرضى", "الحسابات"]);
        expect(links.map(link => link.getAttribute("href"))).toEqual(["/page0", "/page1", "/page2"]);
        expect(links.map(link => link.getAttribute("aria-current"))).toEqual([null, "page", null]);
    });

    test("a plain press is the page's, one with Ctrl the browser's @PART-160", async () => {
        const {user, onNavigate} = await showFrame();
        const seen = followed();
        const link = within(computerMenu()).getByRole("link", {name: "الحسابات"});
        await user.click(link);
        expect(onNavigate.mock.calls).toEqual([["/page2"]]);
        fireEvent.click(link, {ctrlKey: true});
        expect(onNavigate).toHaveBeenCalledTimes(1);
        expect(seen).toEqual([false, true]);
    });

    test.each([
        [390, 3], [390, 4], [390, 5], [390, 6], [1099, 3], [1099, 4], [1099, 5], [1099, 6],
    ])("%d px, %d destinations: at most 4 and «المزيد», whose menu holds the rest @PART-162", async (width, count) => {
        setViewportWidth(width);
        const onNavigate = vi.fn();
        const {user} = await show(
            <Frame clinic={{name: "عيادة النور", letter: "ن"}} destinations={DESTINATIONS.slice(0, count)} current="page0" onNavigate={onNavigate} person="سارة" onLock={nothing} onReport={nothing}>
                <PageTop title="قائمة اليوم"/>
            </Frame>);
        const labels = DESTINATIONS.map(({label}) => label);
        expect(within(phoneMenu()).getAllByRole("link").map(link => plain(link.textContent))).toEqual(labels.slice(0, Math.min(count, 4)));
        await user.click(screen.getByRole("button", {name: "المزيد"}));
        const menu = await screen.findByRole("menu");
        const inMenu = within(menu).getAllByRole("menuitem").map(item => plain(item.textContent));
        expect(inMenu.filter(label => labels.includes(label))).toEqual(labels.slice(4, count));
        if (count > 4) {
            await user.click(within(menu).getByRole("menuitem", {name: labels[count - 1]}));
            await waitFor(() => expect(onNavigate.mock.calls).toEqual([[`/page${count - 1}`]]));
        }
    });
});

describe("BackButton @area:ux", () => {
    test("a link named by its word; a plain press is the page's, once, and one with Ctrl the browser's @PART-165", async () => {
        const onNavigate = vi.fn();
        const {user} = await show(<BackButton href="/staff" onNavigate={onNavigate}>الموظفون</BackButton>);
        const seen = followed();
        const link = screen.getByRole("link", {name: "الموظفون"});
        expect(link).toHaveAttribute("href", "/staff");
        expectIcon(link);
        await user.click(link);
        expect(onNavigate.mock.calls).toEqual([["/staff"]]);
        fireEvent.click(link, {ctrlKey: true});
        expect(onNavigate).toHaveBeenCalledTimes(1);
        expect(seen).toEqual([false, true]);
    });
});

describe("One Frame round every page @area:ux", () => {
    const Booking = () => (
        <>
            <PageTop title="الحجز"/>
            <section aria-label="القائمة">
                <div>
                    <Panel open subject="1" onClose={nothing} title="علي حسن">موعده 5:30 م</Panel>
                    <MainButton onPress={nothing}>احجز</MainButton>
                    <ReturnStrip items={[{id: "1", text: "حجز لم يكتمل: منى"}]} rest={String} onOpenRest={nothing}/>
                </div>
            </section>
        </>
    );
    const App = () => {
        const [page, setPage] = useState("/page0");
        const [text, setText] = useState("");
        return (
            <Frame clinic={{name: "عيادة النور", letter: "ن"}} destinations={DESTINATIONS.slice(0, 2)} onNavigate={setPage} person="سارة" onLock={nothing} onReport={nothing}
                   search={<BarSearch label="ابحث عن مريض" text={text} onTextChange={setText} results={[]} keyOf={String} nameOf={String} show={String} onChoose={nothing}/>}
                   call={{call: {id: 1, number: 5, name: "نعمة علي", doctor: "د. هدى"}, act: {label: "أدخل نعمة", onPress: nothing}, onNoReply: nothing}}>
                {page === "/page0" ? <Booking/> : <PageTop title="المرضى"/>}
            </Frame>
        );
    };
    const drawnByThePage = () => [
        screen.getByRole("complementary", {name: "علي حسن"}), screen.getByRole("button", {name: "احجز"}), screen.getByText("حجز لم يكتمل: منى"),
    ];

    test.each([390, 1366])("%d px: a page's panel, main button and return strip leave its content for their places, and go with it @PART-180", async width => {
        setViewportWidth(width);
        const {user} = await show(<App/>);
        const content = screen.getByRole("region", {name: "القائمة"});
        for (const part of drawnByThePage()) expect(content).not.toContainElement(part);
        await user.click(within(computerMenu()).getByRole("link", {name: "المرضى"}));
        expect(await screen.findByRole("heading", {level: 1, name: "المرضى"})).toBeInTheDocument();
        expect(screen.queryByRole("complementary", {name: "علي حسن"})).not.toBeInTheDocument();
        expect(screen.queryByRole("button", {name: "احجز"})).not.toBeInTheDocument();
        expect(screen.queryByText("حجز لم يكتمل: منى")).not.toBeInTheDocument();
        expect(within(phoneMenu()).getAllByRole("link")).toHaveLength(2);
    });

    test("outside a Frame they stand where the page put them @PART-180", async () => {
        await show(<Booking/>);
        const content = screen.getByRole("region", {name: "القائمة"});
        for (const part of drawnByThePage()) expect(content).toContainElement(part);
    });

    test("another page: the search with its text and the call are the same ones, and the call isn't read again @PART-181", async () => {
        setViewportWidth(1366);
        const {user} = await show(<App/>);
        const search = screen.getAllByRole("combobox", {name: "ابحث عن مريض"})[0];
        await user.type(search, "نع");
        const call = screen.getByRole("button", {name: /^أدخل نعمة/});
        const heard = listen();
        await user.click(within(computerMenu()).getByRole("link", {name: "المرضى"}));
        expect(await screen.findByRole("heading", {level: 1, name: "المرضى"})).toBeInTheDocument();
        expect(screen.getAllByRole("combobox", {name: "ابحث عن مريض"})[0]).toBe(search);
        expect(search).toHaveValue("نع");
        expect(screen.getByRole("button", {name: /^أدخل نعمة/})).toBe(call);
        expect(heard.filter(text => text.includes("نعمة"))).toEqual([]);
    });
});

describe("The bottom bar gives its place to a main button @area:ux", () => {
    const App = () => {
        const [current, setCurrent] = useState("/page1");
        const {label} = DESTINATIONS.find(({href}) => href === current)!;
        return (
            <Frame clinic={{name: "عيادة النور", letter: "ن"}} destinations={DESTINATIONS} onNavigate={setCurrent} person="سارة">
                <PageTop key={current} title={label}/>
                {current !== "/page1" && <MainButton onPress={nothing}>احجز</MainButton>}
            </Frame>
        );
    };
    /** What took the bar's place, or the new page's heading: the document names both. */
    const expectHandedOn = async (page: string) => {
        const heading = await screen.findByRole("heading", {level: 1, name: page});
        await waitFor(() => expect(screen.queryByRole("button", {name: "المزيد"})).not.toBeInTheDocument());
        await waitFor(() => expect([heading, screen.getByRole("button", {name: "احجز"})]).toContain(document.activeElement));
    };

    test("a link of the bar pressed by keyboard: the focus isn't lost with it @PART-234", async () => {
        setViewportWidth(390);
        const {user} = await show(<App/>);
        const link = within(phoneMenu()).getByRole("link", {name: "الحسابات"});
        act(() => link.focus());
        await user.keyboard("{Enter}");
        await expectHandedOn("الحسابات");
    });

    test("a destination of «المزيد» chosen by keyboard: the focus isn't lost either @PART-234", async () => {
        setViewportWidth(390);
        const {user} = await show(<App/>);
        act(() => screen.getByRole("button", {name: "المزيد"}).focus());
        await user.keyboard("{Enter}");
        await waitFor(() => expect(screen.getByRole("menuitem", {name: "العيادة"})).toHaveFocus());
        await user.keyboard("{Enter}");
        await expectHandedOn("العيادة");
    });
});
