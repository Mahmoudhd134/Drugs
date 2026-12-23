import type {AnyElement} from "./types.ts";
import {boxElement} from "./box/index.ts";

/*
 * Every element, in palette order inside its category: one import and one line per element. T1 adds Section, Columns,
 * Table, Tabs, Heading, Paragraph, Divider and Note.
 */
export const ELEMENTS: AnyElement[] = [
    boxElement,
];

/** Undefined for a type this build doesn't know (the "not available" card, design § 5.2). */
export const getElement = (type: string): AnyElement | undefined => ELEMENTS.find(element => element.type === type);
