import {screen} from "@testing-library/react";
import {describe, expect, test, vi} from "vitest";
import {listen, plain, show, stopClock} from "../../test/testUi.tsx";
import {Loading} from "./Loading.tsx";
import {Placeholder} from "./Placeholder.tsx";

describe("Placeholder @area:ux", () => {
    test.each([["ar", "جارٍ التحميل"], ["en", "Loading"]] as const)("%s: a wait shows nothing, then blocks at 0.3 s, words at 2 s, and tells the page at 10 s @PART-076", async (lang, words) => {
        const clock = stopClock();
        const onTooLong = vi.fn();
        await show(<Loading onTooLong={onTooLong}><div data-testid="blocks"/></Loading>, {lang});
        const heard = listen();
        await clock.pass(299);
        expect(screen.queryByTestId("blocks")).not.toBeInTheDocument();
        await clock.pass(1);
        expect(screen.getByTestId("blocks")).toBeInTheDocument();
        await clock.pass(1_699);
        expect(screen.queryByText(words)).not.toBeInTheDocument();
        await clock.pass(1);
        expect(screen.getAllByText(words).length).toBeGreaterThan(0);
        expect(screen.getByTestId("blocks")).toBeInTheDocument();
        expect(heard).toEqual([words]);
        await clock.pass(7_999);
        expect(onTooLong).not.toHaveBeenCalled();
        await clock.pass(1);
        expect(onTooLong).toHaveBeenCalledTimes(1);
        await clock.pass(60_000);
        expect(onTooLong).toHaveBeenCalledTimes(1);
        expect(heard).toEqual([words]);
    });

    test("what comes within 10 seconds: the page isn't told later @PART-076", async () => {
        const clock = stopClock();
        const onTooLong = vi.fn();
        const {again} = await show(<Loading onTooLong={onTooLong}><div data-testid="blocks"/></Loading>);
        await clock.pass(9_999);
        expect(screen.getByTestId("blocks")).toBeInTheDocument();
        again(<p>علي حسن</p>);
        await clock.pass(10_000);
        expect(onTooLong).not.toHaveBeenCalled();
    });

    test.each(["text", "title", "field", "row", "block"] as const)("%s: the blocks aren't read @PART-077", async shape => {
        await show(<div data-testid="place"><Placeholder shape={shape} count={3}/></div>);
        const place = screen.getByTestId("place");
        expect(place.firstElementChild).toHaveAttribute("aria-hidden", "true");
        expect([...place.children].every(child => child.getAttribute("aria-hidden") === "true")).toBe(true);
        expect(plain(place.textContent)).toBe("");
    });
});
