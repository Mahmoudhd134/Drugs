import type {ReactNode} from "react";
import {Users} from "lucide-react";
import {describe, expect, test, vi} from "vitest";
import {screen, waitFor, within} from "@testing-library/react";
import {plain, said, show} from "../../../test/testUi.tsx";
import {Frame} from "../../../ui/frame/Frame.tsx";
import {PageTop} from "../../../ui/frame/PageTop.tsx";
import {ConfirmChange} from "./ConfirmChange.tsx";
import {LeftOpen} from "./LeftOpen.tsx";
import {SavedMark} from "./SavedMark.tsx";

// What a module's screen saves, without internet: docs/features/foundation/tech.md "Mechanisms and their temporary answers"
// ("What saves is marked `records`"); what that means: docs/design/ui-parts.md "For all parts".

const TEXTS = {
    ar: {
        notRecorded: "لم يُسجَّل: لا يوجد إنترنت، ولن يُرسل وحده. اضغط مرة أخرى عندما يعود.",
        tryAgain: "حاول مرة أخرى", oneOther: "واحد آخر ينتظر", allLeft: "كل ما بقي مفتوحًا",
    },
    en: {
        notRecorded: "Not recorded: there is no internet, and it won't be sent by itself. Press again when it is back.",
        tryAgain: "Try again", oneOther: "1 other waiting", allLeft: "Everything left open",
    },
};
const inFrame = (page: ReactNode, offline: boolean) => (
    <Frame clinic={{name: "Trial 1", letter: "T"}} destinations={[{id: "1", label: "Patients", icon: Users, href: "/1"}]} onNavigate={() => undefined} person="Mona Said"
           offline={offline ? "Offline." : undefined}>
        <PageTop title="Example"/>
        {page}
    </Frame>
);

describe.each(["ar", "en"] as const)("what saves, without internet (%s) @area:access", lang => {
    const t = TEXTS[lang];

    test("a change confirmed isn't made: the window stays and says why; with the internet back it is made @ANS-054", async () => {
        const [change, onClose] = [vi.fn(), vi.fn()];
        const drawn = (offline: boolean) =>
            inFrame(<ConfirmChange open onClose={onClose} title="Visit price?" changes={[{from: "300", to: "350"}]} act={{label: "Change it", onPress: change}}/>, offline);
        const {user, again} = await show(drawn(true), {lang});
        const dialog = await screen.findByRole("dialog", {name: "Visit price?"});
        const press = () => user.click(within(dialog).getByRole("button", {name: "Change it"}));
        await press();
        expect(change).not.toHaveBeenCalled();
        expect(onClose).not.toHaveBeenCalled();
        expect(within(dialog).getByText(said(t.notRecorded))).toBeInTheDocument();
        again(drawn(false));
        await press();
        expect(change).toHaveBeenCalledTimes(1);
        await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    });

    test.each(["failed", "unknown"] as const)("«try again» of a screen that saves itself (%s) saves nothing and says why; with the internet back it saves @ANS-054", async state => {
        const tryAgain = vi.fn();
        const drawn = (offline: boolean) => inFrame(<SavedMark state={state} tryAgain={tryAgain}/>, offline);
        const {user, again} = await show(drawn(true), {lang});
        const press = () => user.click(screen.getByRole("button", {name: t.tryAgain}));
        await press();
        expect(tryAgain).not.toHaveBeenCalled();
        expect(screen.getByText(said(t.notRecorded))).toBeInTheDocument();
        again(drawn(false));
        await press();
        expect(tryAgain).toHaveBeenCalledTimes(1);
    });

    test("what was left open: an act that records isn't done and says why, in the strip and in the whole list @PART-189", async () => {
        const record = vi.fn();
        const items = [1, 2, 3, 4].map(number => ({id: String(number), text: `Form ${number}`, act: {label: `Record ${number}`, records: true, onPress: () => record(number)}}));
        const {user} = await show(inFrame(<LeftOpen items={items}/>, true), {lang});
        const refuses = async (number: number) => {
            const button = screen.getByRole("button", {name: `Record ${number}`});
            await user.click(button);
            expect(record).not.toHaveBeenCalled();
            expect(button).toHaveAttribute("aria-disabled", "true");
            const reasons = (button.getAttribute("aria-describedby") ?? "").split(" ").map(id => plain(document.getElementById(id)?.textContent));
            expect(reasons).toContain(t.notRecorded);
        };
        await refuses(1);
        await user.click(screen.getByRole("button", {name: said(t.oneOther)}));
        expect(screen.getByRole("list", {name: t.allLeft})).toBeInTheDocument();
        await refuses(4);
    });
});
