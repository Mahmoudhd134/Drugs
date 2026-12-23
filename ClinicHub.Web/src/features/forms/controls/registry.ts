import type {AnyControl} from "./types.ts";
import {shortTextControl} from "./text/index.ts";

/*
 * Every control, in palette order inside its category: one import and one line per control. T1 adds the rest of Basics
 * (long text, number, dropdown, radio, checkboxes, yes/no, date, time).
 */
export const CONTROLS: AnyControl[] = [
    shortTextControl,
];

/** Undefined for a type this build doesn't know (the "not available" card, design § 5.2). */
export const getControl = (type: string): AnyControl | undefined => CONTROLS.find(control => control.type === type);
