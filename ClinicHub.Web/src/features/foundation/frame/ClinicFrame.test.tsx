import {act, screen, within} from "@testing-library/react";
import {afterEach, describe, expect, test, vi} from "vitest";
import {read, reads, renderFoundation, SETUP_TEXTS} from "../../../test/pages/foundation.tsx";
import {PageTop} from "../../../ui/frame/PageTop.tsx";
import type {PartPage} from "../contract/partPage.ts";

// A trial clinic's frame, whatever page stands in it: docs/features/foundation/tech.md "In the SPA".

const OFFLINE = {ar: "لا يوجد إنترنت. ما تضغطه الآن لا يُسجَّل.", en: "No internet. What you press now isn't recorded."};
/** The device loses its internet, or has it back. */
const connect = (isOnline: boolean) => act(async () => {
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(isOnline);
    window.dispatchEvent(new Event(isOnline ? "online" : "offline"));
});
// Whoever listens beside the frame hears that it is back, also after a test that failed
afterEach(() => connect(true));

const PAGES: PartPage[] = [{part: "services", path: "/services", element: <PageTop title="8 services"/>}];

describe.each(["ar", "en"] as const)("a trial clinic's frame (%s) @area:access", lang => {
    const t = SETUP_TEXTS[lang];
    const offlineStrips = () => screen.queryAllByRole("status").map(status => read(status.textContent)).filter(text => text === OFFLINE[lang]);

    test("the internet goes while a page is open: the strip says so, and what a press does now; it goes when it is back @PLACE-045", async () => {
        await renderFoundation({lang});
        expect(offlineStrips()).toEqual([]);
        await connect(false);
        expect(offlineStrips()).toEqual([OFFLINE[lang]]);
        await connect(true);
        expect(offlineStrips()).toEqual([]);
    });

    test("a page opened without internet says so from the start @PLACE-045", async () => {
        await connect(false);
        await renderFoundation({lang});
        expect(offlineStrips()).toEqual([OFFLINE[lang]]);
    });

    test("a line opens its page and goes with the one before: the focus is on the new page's content @PLACE-046", async () => {
        const {user} = await renderFoundation({lang, pages: PAGES});
        const main = screen.getByRole("main");
        act(() => within(main).getByRole("link", {name: reads(t.lines[2])}).focus());
        await user.keyboard("{Enter}");
        expect(await screen.findByRole("heading", {level: 1, name: "8 services"})).toBeInTheDocument();
        expect(main).toHaveFocus();
    });
});
