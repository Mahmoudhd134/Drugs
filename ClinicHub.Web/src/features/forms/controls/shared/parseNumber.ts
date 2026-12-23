/** What a number input holds: a finite number, or `undefined` for empty or text that isn't one. */
export const parseNumber = (raw: string): number | undefined => {
    if (raw.trim() === "") return undefined;
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? parsed : undefined;
};
