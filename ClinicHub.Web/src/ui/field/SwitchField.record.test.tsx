import {screen, waitFor} from "@testing-library/react";
import {useState} from "react";
import {describe, expect, test, vi} from "vitest";
import {anAnswer, leaveWithMouse, nextPress, show} from "../../test/testUi.tsx";
import {SwitchField} from "./SwitchField.tsx";

// A switch that stays on the page while its record changes, as in a panel that follows the list: docs/design/ui-parts.md.

type Doctor = { id: string; isOpen: boolean };
const [AHMED, HODA] = ["د. أحمد", "د. هدى"];
const LABEL = "الحجز من البيت";

/** Shows Ahmed's switch, whose press goes on to Hoda's at once; each record is turned when its own answer comes. */
const Panel = ({isKeyed, onChange, answers}: { isKeyed: boolean; onChange: (id: string, on: boolean) => void; answers: Record<string, Promise<unknown>> }) => {
    const [doctors, setDoctors] = useState<Doctor[]>([{id: AHMED, isOpen: false}, {id: HODA, isOpen: false}]);
    const [shown, setShown] = useState(AHMED);
    const doctor = doctors.find(({id}) => id === shown)!;
    return (
        <>
            <h2>{doctor.id}</h2>
            <button type="button" onClick={() => setShown(AHMED)}>أحمد من جديد</button>
            <SwitchField
                key={isKeyed ? doctor.id : "one for all"} label={LABEL} words={{on: "مفتوح", off: "مقفول"}} on={doctor.isOpen}
                onChange={async on => {
                    onChange(doctor.id, on);
                    if (doctor.id === AHMED) setShown(HODA);
                    await answers[doctor.id];
                    setDoctors(now => now.map(one => one.id === doctor.id ? {...one, isOpen: on} : one));
                }}
            />
        </>
    );
};
const theSwitch = () => screen.getByRole("switch", {name: LABEL});
const isWorking = () => theSwitch().getAttribute("aria-busy") === "true";
const showPanel = async (isKeyed: boolean) => {
    const answers = {[AHMED]: anAnswer(), [HODA]: anAnswer()};
    const onChange = vi.fn();
    const shown = await show(<Panel isKeyed={isKeyed} onChange={onChange} answers={{[AHMED]: answers[AHMED].promise, [HODA]: answers[HODA].promise}}/>);
    return {...shown, answers, onChange};
};

describe("a switch whose record changes @area:ux", () => {
    test("pressed twice quickly: only the first record is turned; the second shows its own state and no working mark, and turns at its own first press, also before the first one's answer @PART-300", async () => {
        const {user, container, answers, onChange} = await showPanel(true);
        const marks = container.querySelectorAll("svg").length;
        await user.dblClick(theSwitch());
        expect(screen.getByRole("heading", {name: HODA})).toBeInTheDocument();
        expect(onChange.mock.calls).toEqual([[AHMED, true]]);
        expect(theSwitch()).toHaveAttribute("aria-checked", "false");
        expect(isWorking()).toBe(false);
        expect(container.querySelectorAll("svg")).toHaveLength(marks);

        // Her own press: the hand left the place of the first one
        leaveWithMouse();
        nextPress();
        await user.click(theSwitch());
        expect(onChange.mock.calls).toEqual([[AHMED, true], [HODA, true]]);
        expect(isWorking()).toBe(true);

        await answers[AHMED].come();
        expect(isWorking(), "his answer isn't hers").toBe(true);
        expect(theSwitch()).toHaveAttribute("aria-checked", "false");
        await answers[HODA].come();
        await waitFor(() => expect(theSwitch()).toHaveAttribute("aria-checked", "true"));
        expect(isWorking()).toBe(false);
    });

    test("the first answer comes after the change: his record is turned and hers stays, ready for its first press @PART-300", async () => {
        const {user, answers, onChange} = await showPanel(true);
        await user.click(theSwitch());
        await answers[AHMED].come();
        expect(screen.getByRole("heading", {name: HODA})).toBeInTheDocument();
        expect(theSwitch()).toHaveAttribute("aria-checked", "false");
        expect(screen.getByText("مقفول")).toBeVisible();
        expect(isWorking()).toBe(false);
        leaveWithMouse();
        nextPress();
        await user.click(screen.getByRole("button", {name: "أحمد من جديد"}));
        expect(theSwitch()).toHaveAttribute("aria-checked", "true");
        expect(onChange.mock.calls).toEqual([[AHMED, true]]);
    });

    test("one switch for all records, without the record's key, is what this guards against: the second one works for the first and takes no press @PART-300", async () => {
        const {user, answers, onChange} = await showPanel(false);
        await user.click(theSwitch());
        expect(screen.getByRole("heading", {name: HODA})).toBeInTheDocument();
        expect(isWorking()).toBe(true);
        leaveWithMouse();
        nextPress();
        await user.click(theSwitch());
        expect(onChange.mock.calls).toEqual([[AHMED, true]]);
        await answers[AHMED].come();
    });
});
