import {screen} from "@testing-library/react";
import {Users} from "lucide-react";
import {describe, expect, test, vi} from "vitest";
import {setViewportWidth} from "../../test/viewport.ts";
import {expectIcon, expectInOrder, leaveWithMouse, show} from "../../test/testUi.tsx";
import {Frame} from "../frame/Frame.tsx";
import {PageTop} from "../frame/PageTop.tsx";
import {OfflineStrip} from "./OfflineStrip.tsx";
import {Strips} from "./Strips.tsx";

const NAMES = ["علي", "منى", "عادل", "نعمة", "سعيد", "هدى", "كريم"];
const showStrips = async (count: number, most?: number) => {
    const onComplete = vi.fn();
    const onOpenRest = vi.fn();
    const items = NAMES.slice(0, count).map(name => ({id: name, text: `حجز لم يكتمل: ${name}`, act: {label: `أكمل حجز ${name}`, onPress: () => onComplete(name)}}));
    const shown = await show(<div data-testid="place"><Strips items={items} most={most} rest={hidden => `${hidden} آخرون ينتظرون إجراءً`} onOpenRest={onOpenRest}/></div>);
    return {...shown, onComplete, onOpenRest};
};

describe("Strips @area:ux", () => {
    // What only a phone or only a computer shows may be hidden by css, which jsdom doesn't know: that is for the browser tests
    test.each([
        ["the computer", 1366, undefined, 3, "4 آخرون ينتظرون إجراءً"],
        ["the computer, at most 2", 1366, 2, 2, "5 آخرون ينتظرون إجراءً"],
        ["the phone", 390, undefined, 1, "6 آخرون ينتظرون إجراءً"],
    ])("7 things on %s: the first ones, then a button that names the rest and opens them @PART-120", async (_where, width, most, count, rest) => {
        setViewportWidth(width);
        const {user, onComplete, onOpenRest} = await showStrips(7, most);
        const texts = screen.getAllByText(/^حجز لم يكتمل: /).map(element => element.textContent);
        expect(texts.slice(0, count)).toEqual(NAMES.slice(0, count).map(name => `حجز لم يكتمل: ${name}`));
        expect(texts.length).toBeLessThanOrEqual(most ?? 3);
        const restButton = screen.getByRole("button", {name: rest});
        expectInOrder(screen.getByRole("button", {name: `أكمل حجز ${NAMES[count - 1]}`}), restButton);
        await user.click(restButton);
        expect(onOpenRest).toHaveBeenCalledTimes(1);
        expect(onComplete).not.toHaveBeenCalled();
        await user.click(screen.getByRole("button", {name: "أكمل حجز علي"}));
        expect(onComplete.mock.calls).toEqual([["علي"]]);
    });

    test("one thing: its own button and none for a rest @PART-120", async () => {
        await showStrips(1);
        expect(screen.getAllByRole("button").map(button => button.textContent)).toEqual(["أكمل حجز علي"]);
    });

    test("3 things on the computer: none is counted as hidden there @PART-120", async () => {
        setViewportWidth(1366);
        await showStrips(3);
        expect(screen.getAllByText(/^حجز لم يكتمل: /)).toHaveLength(3);
        expect(screen.queryByText(/^0 آخرون/)).not.toBeInTheDocument();
    });

    test("the same words on two lines: each button's name says which @PART-206", async () => {
        const pressed = vi.fn();
        const items = ["علي", "منى"].map(name => ({id: name, text: `حجز لم يكتمل: ${name}`, act: {label: "أكمل", name: `أكمل حجز ${name}`, onPress: () => pressed(name)}}));
        const {user} = await show(<Strips items={items} rest={String} onOpenRest={vi.fn()}/>);
        const button = screen.getByRole("button", {name: "أكمل حجز منى"});
        expect(button).toHaveTextContent(/^أكمل$/);
        await user.click(button);
        expect(pressed.mock.calls).toEqual([["منى"]]);
    });

    test("no internet: an act that records isn't done and says why, one that only opens is; with the internet back both are @PART-189", async () => {
        const [record, open] = [vi.fn(), vi.fn()];
        const items = [
            {id: "1", text: "لم يُسجَّل حضور علي", act: {label: "سجّل حضور علي", records: true, onPress: record}},
            {id: "2", text: "حجز لم يكتمل: منى", act: {label: "أكمل حجز منى", onPress: open}},
        ];
        const drawn = (offline?: string) => (
            <Frame clinic={{name: "عيادة النور", letter: "ن"}} destinations={[{id: "1", label: "المرضى", icon: Users, href: "/1"}]} onNavigate={vi.fn()} person="سارة" offline={offline}>
                <PageTop title="المرضى"/>
                <Strips items={items} rest={String} onOpenRest={vi.fn()}/>
            </Frame>
        );
        const {user, again} = await show(drawn("لا يوجد إنترنت."));
        const press = (name: string) => user.click(screen.getByRole("button", {name}));
        await press("سجّل حضور علي");
        expect(record).not.toHaveBeenCalled();
        expect(screen.getByRole("button", {name: "سجّل حضور علي"})).toHaveAttribute("aria-disabled", "true");
        expect(screen.getByText("لم يُسجَّل: لا يوجد إنترنت، ولن يُرسل وحده. اضغط مرة أخرى عندما يعود.")).toBeInTheDocument();
        await press("أكمل حجز منى");
        expect(open).toHaveBeenCalledTimes(1);
        // The strip guards the place of a done act, which is every place here
        leaveWithMouse();
        again(drawn());
        await press("سجّل حضور علي");
        expect(record).toHaveBeenCalledTimes(1);
    });

    test("nothing waiting: no strip @PART-122", async () => {
        await showStrips(0);
        expect(screen.getByTestId("place")).toBeEmptyDOMElement();
    });

    test("no internet: a status with the page's sentence @PART-123", async () => {
        await show(<OfflineStrip>لا يوجد إنترنت. هذه القائمة كما كانت 8:31 م.</OfflineStrip>);
        expect(screen.getByRole("status")).toHaveTextContent("لا يوجد إنترنت. هذه القائمة كما كانت 8:31 م.");
        expectIcon(screen.getByRole("status"));
    });
});
