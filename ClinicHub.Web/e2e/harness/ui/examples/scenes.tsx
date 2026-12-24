import type {Example} from "../Example.ts";
import {BookingScene} from "../scenes/BookingScene.tsx";
import {EveryKind, Icons, LongWords} from "../scenes/ButtonScenes.tsx";
import {CalendarAnywhere, Choice, Corners, Loads, LooksOnLeaving, TallMenu} from "../scenes/FieldScenes.tsx";
import {FrameScene} from "../scenes/FrameScene.tsx";
import {GuardedFields} from "../scenes/GuardedFieldsScene.tsx";
import {GuardedList} from "../scenes/GuardedList.tsx";
import {ListScene} from "../scenes/ListScene.tsx";
import {GuardedMenus, MenuOverButtons, MenusOverLines} from "../scenes/MenuScenes.tsx";
import {MixedFrame, MixedText, MixedWindow} from "../scenes/MixedText.tsx";
import {NextPatient} from "../scenes/NextPatient.tsx";
import {OverButtons} from "../scenes/OverButtonsScene.tsx";
import {PanelGoesScene} from "../scenes/PanelGoesScene.tsx";
import {SecondPressScene} from "../scenes/SecondPressScene.tsx";
import {SevenWaiting} from "../scenes/StripScene.tsx";
import {WindowOverList, WindowScene} from "../scenes/WindowScene.tsx";
import {WrongFieldsScene} from "../scenes/WrongFieldsScene.tsx";

/** What the browser tests of behaviour open (e2e/ui-parts), each alone. */
export const examples: Example[] = [
    {title: "Buttons of every kind", show: tools => <EveryKind {...tools}/>},
    {title: "Long words", show: tools => <LongWords {...tools}/>},
    {title: "Icons", show: tools => <Icons {...tools}/>},
    {title: "Guarded list", show: tools => <GuardedList after="next" {...tools}/>},
    {title: "Guarded list that moves", show: tools => <GuardedList after="moves" {...tools}/>},
    {title: "Guarded list that opens", show: tools => <GuardedList after="opens" {...tools}/>},
    {title: "Guarded menus", show: tools => <GuardedMenus {...tools}/>},
    {title: "Guarded menus at once", show: tools => <GuardedMenus atOnce {...tools}/>},
    {title: "Menus over lines", show: tools => <MenusOverLines {...tools}/>},
    {title: "Menus over lines at once", show: tools => <MenusOverLines atOnce {...tools}/>},
    {title: "Menu over buttons", show: tools => <MenuOverButtons {...tools}/>},
    {title: "Choice", show: () => <Choice/>},
    {title: "Menus in every corner", show: tools => <Corners kind="menu" {...tools}/>},
    {title: "Lists in every corner", show: tools => <Corners kind="list" {...tools}/>},
    {title: "Calendar anywhere", show: () => <CalendarAnywhere/>},
    {title: "Tall menu", show: tools => <TallMenu {...tools}/>},
    {title: "List that loads", show: tools => <Loads {...tools}/>},
    {title: "Window", show: tools => <WindowScene fields={2} {...tools}/>},
    {title: "Tall window", show: tools => <WindowScene fields={14} {...tools}/>},
    {title: "Window over a list", show: tools => <WindowOverList {...tools}/>},
    {title: "Error that appears on leaving", show: tools => <LooksOnLeaving start="" {...tools}/>},
    {title: "Error that goes on leaving", show: tools => <LooksOnLeaving start="لا" {...tools}/>},
    {title: "Seven waiting", show: tools => <SevenWaiting {...tools}/>},
    {title: "Page", show: tools => <FrameScene {...tools}/>},
    {title: "Page with a panel", show: tools => <FrameScene first={{panel: "fields"}} {...tools}/>},
    {title: "Page with a menu", show: tools => <FrameScene first={{menu: true}} {...tools}/>},
    {title: "Page with a call", show: tools => <FrameScene first={{call: "person"}} {...tools}/>},
    {title: "Full page with a call", show: tools => <FrameScene first={{call: "person", destinations: 6}} {...tools}/>},
    {title: "Page that asks for a call", show: tools => <FrameScene first={{call: "loading"}} {...tools}/>},
    {title: "Page with a result", show: tools => <FrameScene first={{result: true}} {...tools}/>},
    {title: "Page without internet", show: tools => <FrameScene first={{offline: true}} {...tools}/>},
    {title: "Page whose panel follows the line", show: tools => <FrameScene first={{follows: true}} {...tools}/>},
    {title: "Long form with wrong fields", show: tools => <WrongFieldsScene {...tools}/>},
    {title: "Panel whose buttons go", show: tools => <PanelGoesScene {...tools}/>},
    {title: "Booking that closes", show: tools => <BookingScene closes {...tools}/>},
    {title: "Booking", show: tools => <BookingScene {...tools}/>},
    {title: "Second press", show: tools => <SecondPressScene {...tools}/>},
    {title: "Second press, the line goes at once", show: tools => <SecondPressScene line="goes at once" {...tools}/>},
    {title: "Second press, a line comes above", show: tools => <SecondPressScene line="gets one above" {...tools}/>},
    {title: "Second press, beside a panel", show: tools => <SecondPressScene hasFiles {...tools}/>},
    {title: "Second press, menus", show: tools => <SecondPressScene hasMenus {...tools}/>},
    {title: "Second press, a window", show: tools => <SecondPressScene opens="window" {...tools}/>},
    {title: "Second press, a strip", show: tools => <SecondPressScene strip="done" {...tools}/>},
    {title: "Second press, a strip that opens", show: tools => <SecondPressScene strip="opened" {...tools}/>},
    {title: "Second press, a strip that answers later", show: tools => <SecondPressScene strip="done" waits {...tools}/>},
    {title: "Second press, a strip that opens later", show: tools => <SecondPressScene strip="opened" waits {...tools}/>},
    {title: "Second press, calls that open later", show: tools => <SecondPressScene calls waits {...tools}/>},
    {title: "Second press, calls", show: tools => <SecondPressScene calls {...tools}/>},
    {title: "Guarded switches", show: tools => <GuardedFields field="switch" {...tools}/>},
    {title: "Guarded checkboxes", show: tools => <GuardedFields field="checkbox" {...tools}/>},
    {title: "Guarded choices", show: tools => <GuardedFields field="choice" {...tools}/>},
    {title: "Guarded lists", show: tools => <GuardedFields field="select" {...tools}/>},
    {title: "Next patient", show: tools => <NextPatient {...tools}/>},
    {title: "Next patient, in a guard", show: tools => <NextPatient isGuarded {...tools}/>},
    {title: "Next patient, only opens", show: tools => <NextPatient opens {...tools}/>},
    {title: "Guarded switches that stay", show: tools => <GuardedFields field="switch" stays {...tools}/>},
    {title: "List over buttons", show: tools => <OverButtons field="select" {...tools}/>},
    {title: "Results over buttons", show: tools => <OverButtons field="search" {...tools}/>},
    {title: "Patients", show: tools => <ListScene {...tools}/>},
    {title: "Patients, the act only opens", show: tools => <ListScene opens {...tools}/>},
    {title: "Patients, the names are links", show: tools => <ListScene leads {...tools}/>},
    {title: "Mixed text", show: () => <MixedText/>},
    {title: "Mixed text in a window", show: () => <MixedWindow/>},
    {title: "Mixed text in a frame", show: () => <MixedFrame/>},
];
