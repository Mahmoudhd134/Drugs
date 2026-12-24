import {screen, waitFor} from "@testing-library/react";
import {describe, expect, test, vi} from "vitest";
import {aDay, alerts, listen, show} from "../../test/testUi.tsx";
import {PressGuard} from "../button/PressGuard.tsx";
import {DateField} from "./DateField.tsx";

const month = vi.hoisted(() => ({comes: false, asked: 0}));
vi.mock("./DayPicker.tsx", async original => {
    month.asked++;
    if (!month.comes) throw new Error("no answer");
    return original();
});

/** A date field whose month didn't come, with the focus on «حاول مرة أخرى». */
const showFailed = async () => {
    const shown = await show(<PressGuard><DateField label="موعد الزيارة" today={aDay("2026-12-22")} value={null} onChange={vi.fn()}/></PressGuard>);
    const again = await screen.findByRole("button", {name: "حاول مرة أخرى"});
    again.focus();
    const asked = month.asked;
    /** Presses it, and waits for the answer. */
    const press = async (times: number) => {
        await shown.user.keyboard("{Enter}");
        await waitFor(() => expect(month.asked).toBe(asked + times));
        await waitFor(() => expect(screen.queryByRole("button", {name: "حاول مرة أخرى"})?.getAttribute("aria-busy") ?? null).toBeNull());
    };
    return {...shown, again, press};
};

describe("DateField whose month doesn't come @area:ux", () => {
    // One test, in this order: a month that came once is there for every field after it
    test("«حاول مرة أخرى» that failed says so and isn't done: in a guard Enter right after it asks again, and the month comes @PART-235", async () => {
        const {press, again} = await showFailed();
        const heard = listen();
        await press(1);
        expect(again).toHaveFocus();
        const said = [...heard, ...alerts()];
        month.comes = true;
        await press(2);
        expect(await screen.findByRole("grid")).toBeInTheDocument();
        expect(said, "what the person was told").not.toEqual([]);
    });
});
