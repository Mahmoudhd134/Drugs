import {screen} from "@testing-library/react";
import {describe, expect, test, vi} from "vitest";
import {alerts, expectInOrder, listen, show, stopClock} from "../../test/testUi.tsx";
import {DoctorCall} from "./DoctorCall.tsx";

const ALI = {id: 7, number: 5, name: "علي حسن", doctor: "د. هدى"};
const MONA = {id: 8, number: 6, name: "منى سعيد", doctor: "د. هدى"};
const drawn = (call: typeof ALI | null, more?: number, onEnter = vi.fn(), onNoReply = vi.fn()) => (
    <DoctorCall call={call && {...call}} more={more} act={{label: `أدخل ${call?.name.split(" ")[0]}`, onPress: onEnter}} onNoReply={onNoReply}/>
);

describe("DoctorCall @area:ux", () => {
    test("read out once for its id, politely; drawn again, nothing is read @PART-154", async () => {
        const clock = stopClock();
        const {again} = await show(drawn(null));
        const heard = listen();
        again(drawn(ALI));
        await clock.pass(1_000);
        expect(heard).toHaveLength(1);
        for (const word of ["5", "علي حسن"]) expect(heard[0]).toContain(word);
        expect(alerts()).toEqual([]);
        again(drawn(ALI));
        again(drawn(ALI));
        await clock.pass(60_000);
        expect(heard).toHaveLength(1);
        again(drawn(MONA));
        await clock.pass(1_000);
        expect(heard).toHaveLength(2);
        expect(heard[1]).toContain("منى سعيد");
    });

    test.each([["ar", "مطلوب الآن"], ["en", "Patient called now"]] as const)("%s: «%s» @PART-209", async (lang, words) => {
        await show(drawn(ALI), {lang});
        expect(screen.getAllByText(words).length).toBeGreaterThan(0);
    });

    test("two calls: the older with «+1» @PART-155", async () => {
        await show(drawn(ALI, 1));
        const enter = screen.getByRole("button", {name: "أدخل علي"});
        const noReply = screen.getByRole("button", {name: "لا رد"});
        expectInOrder(screen.getAllByText("مطلوب الآن")[0], enter, noReply);
        expect(screen.getAllByText("علي حسن").length).toBeGreaterThan(0);
        expect(screen.getByText("+1")).toBeVisible();
    });

    test.each([["أدخل علي", 0], ["لا رد", 1]])("«%s» does its own act on the older call @PART-155", async (name, which) => {
        stopClock();
        const acts = [vi.fn(), vi.fn()];
        const {user} = await show(drawn(ALI, 1, ...acts));
        await user.click(screen.getByRole("button", {name}));
        expect(acts.map(act => act.mock.calls.length)).toEqual(which === 0 ? [1, 0] : [0, 1]);
    });

    test.each([undefined, 0])("one call (more: %s): no such mark @PART-155", async more => {
        await show(drawn(ALI, more));
        expect(screen.getByRole("button", {name: "لا رد"})).toBeInTheDocument();
        expect(screen.queryByText(/^\+/)).not.toBeInTheDocument();
    });
});
