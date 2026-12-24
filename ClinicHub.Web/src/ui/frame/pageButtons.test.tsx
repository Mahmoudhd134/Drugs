import {screen, waitFor, within} from "@testing-library/react";
import {Users} from "lucide-react";
import type {ReactNode} from "react";
import {describe, expect, test, vi} from "vitest";
import {expectInOrder, plain, show} from "../../test/testUi.tsx";
import {setViewportWidth} from "../../test/viewport.ts";
import type {Act} from "../types.ts";
import {Frame} from "./Frame.tsx";
import {MainButton} from "./MainButton.tsx";
import {PageTop} from "./PageTop.tsx";
import type {FrameProps} from "./types.ts";

/** The button beside a main button, and what the phone's «المزيد» holds for the whole frame (docs/design/ui-parts.md, "Frame"). */

const nothing = () => undefined;
const inFrame = (page: ReactNode, more: Partial<FrameProps> = {}) => (
    <Frame clinic={{name: "عيادة النور", letter: "ن"}} destinations={[{id: "1", label: "المرضى", icon: Users, href: "/1"}]} onNavigate={nothing} person="سارة" {...more}>
        <PageTop title="المرضى"/>
        {page}
    </Frame>
);
const button = (name: string) => screen.getByRole("button", {name});

describe("The button beside a main button @area:ux", () => {
    const pair = (book: () => void, leave: Partial<Act>) =>
        <MainButton onPress={book} leave={{label: "ليس الآن", onPress: nothing, ...leave}}>احجز</MainButton>;

    test.each([390, 1366])("%d px: «ليس الآن» stands after the main one, and each does its own act alone @PART-260", async width => {
        setViewportWidth(width);
        const [book, leave] = [vi.fn(), vi.fn()];
        const {user} = await show(inFrame(pair(book, {onPress: leave})));
        expectInOrder(button("احجز"), button("ليس الآن"));
        await user.click(button("ليس الآن"));
        expect(leave).toHaveBeenCalledTimes(1);
        expect(book).not.toHaveBeenCalled();
        await user.click(button("احجز"));
        expect(book).toHaveBeenCalledTimes(1);
        expect(leave).toHaveBeenCalledTimes(1);
    });

    test("its name says whose it is, and holds the words that are seen @PART-206", async () => {
        await show(inFrame(pair(nothing, {name: "ليس الآن: حجز علي حسن"})));
        expect(plain(button("ليس الآن: حجز علي حسن").textContent)).toBe("ليس الآن");
    });

    test("no internet: it works on, unless it records something @PART-189", async () => {
        const leave = vi.fn();
        const {user, again} = await show(inFrame(pair(nothing, {onPress: leave}), {offline: "لا يوجد إنترنت."}));
        await user.click(button("ليس الآن"));
        expect(leave).toHaveBeenCalledTimes(1);
        again(inFrame(pair(nothing, {onPress: leave, records: true}), {offline: "لا يوجد إنترنت."}));
        await user.click(button("ليس الآن"));
        expect(leave).toHaveBeenCalledTimes(1);
        expect(button("ليس الآن")).toHaveAttribute("aria-disabled", "true");
    });
});

describe.each([
    ["ar", "المزيد", "مشكلة أو طلب", "اقفل أو بدّل"], ["en", "More", "Problem or request", "Lock or switch user"],
] as const)("What «المزيد» holds for the whole frame (%s) @area:ux", (lang, more, report, lock) => {
    const openMore = async (acts: Pick<FrameProps, "onReport" | "onLock">) => {
        setViewportWidth(390);
        const {user} = await show(inFrame(null, {...acts, account: [{id: "logout", label: "Leave", onPress: nothing}]}), {lang});
        await user.click(button(more));
        return {user, menu: await screen.findByRole("menu")};
    };

    test.each([["onReport", report], ["onLock", lock]] as const)("%s: «%s» stands there and does its own act, once @PART-262", async (own, name) => {
        const acts = {onReport: vi.fn(), onLock: vi.fn()};
        const {user, menu} = await openMore(acts);
        await user.click(within(menu).getByRole("menuitem", {name}));
        await waitFor(() => expect(acts[own]).toHaveBeenCalledTimes(1));
        expect(acts[own === "onReport" ? "onLock" : "onReport"]).not.toHaveBeenCalled();
    });

    test("given neither act, neither stands there @PART-262", async () => {
        const {menu} = await openMore({});
        expect(within(menu).getAllByRole("menuitem").map(item => plain(item.textContent))).toEqual(["Leave"]);
    });
});
