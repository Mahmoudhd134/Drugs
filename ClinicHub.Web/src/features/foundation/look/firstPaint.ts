import {LAST, readItem, writeItem} from "./storage.ts";

/*
 * What is drawn before the application (firstPaint.entry.ts, a script in index.html) as the application sees it. It is in the
 * main bundle, so it knows nothing of shades.
 */

export const FIRST_PAINT_ID = "clinic-first-paint";
/**
 * `kept`: the last look of this clinic here. `waiting`: no colour, the look isn't known yet. `known`: it is, and its frame
 * is on its way. `ours`: it took too long. */
export type FirstPaint = { state: "kept" | "waiting" | "known" | "ours"; clinicId?: string; theme?: string; color?: string };

/** What is still on the screen from before the application. */
export const firstPaint = () => document.getElementById(FIRST_PAINT_ID)?.dataset as FirstPaint | undefined;
export const endFirstPaint = () => document.getElementById(FIRST_PAINT_ID)?.remove();

type Context = { type: string; clinicId?: number; isTrial?: boolean } | null;

/**
 * Told on every change of the session: remembers which trial clinic this device is in, for the next first paint, and takes this
 * one away when the session is anywhere else. `undefined`: the session couldn't be read, so nothing new is known.
 */
export const followContext = (context: Context | undefined) => {
    if (context === undefined) return endFirstPaint();
    const clinicId = context?.isTrial ? String(context.clinicId) : null;
    if (readItem(LAST) !== clinicId) writeItem(LAST, clinicId);
    const painted = firstPaint();
    if (!painted) return;
    if (clinicId === null || (painted.clinicId !== undefined && painted.clinicId !== clinicId)) endFirstPaint();
    else if (painted.state === "waiting") painted.state = "known";
};
