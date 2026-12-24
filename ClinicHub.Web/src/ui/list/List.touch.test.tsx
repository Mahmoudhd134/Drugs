import {act} from "react";
import {screen} from "@testing-library/react";
import {expect, test, vi} from "vitest";
import {said, show, stopClock} from "../../test/testUi.tsx";
import type {Outcome} from "../types.ts";
import {Line} from "./Line.tsx";
import {List} from "./List.tsx";

// A file of its own: a place that was pressed stays deaf to touch for its whole time, and without a layout every place is the same,
// so what the tests before pressed would keep this press away.

test("a line's own button pressed by touch: only its act runs; the line opens by its name @PART-288 @area:ux", async () => {
    const clock = stopClock();
    const [onOpen, onEnter] = [vi.fn((): Outcome => "opened"), vi.fn()];
    const {user} = await show(
        <List label="مرضى اليوم">{["علي حسن", "منى سعيد"].map(name => (
            <Line key={name} id={name} name={name} open={{onPress: onOpen}} act={{label: "أدخل", name: `أدخل ${name}`, onPress: () => onEnter(name)}}/>
        ))}</List>);
    const touch = (name: string) => act(() => user.pointer({keys: "[TouchA]", target: screen.getByRole("button", {name: said(name)})}));
    await touch("أدخل منى سعيد");
    expect(onEnter.mock.calls).toEqual([["منى سعيد"]]);
    expect(onOpen).not.toHaveBeenCalled();
    await clock.pass(4_000);
    await touch("منى سعيد");
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(onEnter).toHaveBeenCalledTimes(1);
});
