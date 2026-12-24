/**
 * Where the screen starts for what is stuck to its top or as tall as it: under the strip of a trial copy, which sets this
 * variable while it is there (docs/features/operations/tech.md, "The strip").
 */
export const SCREEN_TOP = "var(--trial-strip-height, 0px)";

/** So many pixels under it. */
export const underScreenTop = (pixels: number) => `calc(${pixels}px + ${SCREEN_TOP})`;
